/**
 * Storage Manager - Handles all chrome.storage operations
 * Provides type-safe interface for storing and retrieving extension data
 */

import type {
  CopiedText,
  CopiedTextsData,
  UserSettings,
  ExtensionResponse,
} from '../types/index';
import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../types/index';
import { logger } from '../utils/logger';

class StorageManager {
  /**
   * Save a new copied text to storage
   */
  async saveCopiedText(text: CopiedText): Promise<ExtensionResponse<void>> {
    try {
      const existingData = await this.getAllCopiedTexts();

      // Add new item at the beginning (most recent first)
      const items = [text, ...existingData.items];

      // Get settings to check max items
      const settings = await this.getSettings();

      // Trim to max items if needed
      const trimmedItems = items.slice(0, settings.maxStoredItems);

      const dataToSave: CopiedTextsData = {
        items: trimmedItems,
        lastUpdated: Date.now(),
      };

      await chrome.storage.local.set({
        [STORAGE_KEYS.COPIED_TEXTS]: dataToSave,
      });

      logger.info('Copied text saved successfully', { id: text.id });

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to save copied text', error);
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Get all copied texts from storage
   */
  async getAllCopiedTexts(): Promise<CopiedTextsData> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.COPIED_TEXTS);
      const data = result[STORAGE_KEYS.COPIED_TEXTS] as
        | CopiedTextsData
        | undefined;

      if (!data) {
        return { items: [], lastUpdated: Date.now() };
      }

      return data;
    } catch (error) {
      logger.error('Failed to get copied texts', error);
      return { items: [], lastUpdated: Date.now() };
    }
  }

  /**
   * Delete a specific copied text by ID
   */
  async deleteCopiedText(id: string): Promise<ExtensionResponse<void>> {
    try {
      const data = await this.getAllCopiedTexts();
      const filteredItems = data.items.filter((item) => item.id !== id);

      const updatedData: CopiedTextsData = {
        items: filteredItems,
        lastUpdated: Date.now(),
      };

      await chrome.storage.local.set({
        [STORAGE_KEYS.COPIED_TEXTS]: updatedData,
      });

      logger.info('Copied text deleted', { id });

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to delete copied text', error);
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Clear all copied texts
   */
  async clearAllCopiedTexts(): Promise<ExtensionResponse<void>> {
    try {
      const emptyData: CopiedTextsData = {
        items: [],
        lastUpdated: Date.now(),
      };

      await chrome.storage.local.set({
        [STORAGE_KEYS.COPIED_TEXTS]: emptyData,
      });

      logger.info('All copied texts cleared');

      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to clear copied texts', error);
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Get user settings
   */
  async getSettings(): Promise<UserSettings> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
      const settings = result[STORAGE_KEYS.SETTINGS] as
        | UserSettings
        | undefined;

      if (!settings) {
        // Return default settings if none exist
        return DEFAULT_SETTINGS;
      }

      return settings;
    } catch (error) {
      logger.error('Failed to get settings', error);
      return DEFAULT_SETTINGS;
    }
  }

  /**
   * Update user settings
   */
  async updateSettings(
    settings: Partial<UserSettings>
  ): Promise<ExtensionResponse<UserSettings>> {
    try {
      const currentSettings = await this.getSettings();
      const updatedSettings = { ...currentSettings, ...settings };

      await chrome.storage.local.set({
        [STORAGE_KEYS.SETTINGS]: updatedSettings,
      });

      logger.info('Settings updated', updatedSettings);

      return { success: true, data: updatedSettings };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to update settings', error);
      return { success: false, error: errorMessage };
    }
  }

  /**
   * Get storage usage statistics
   */
  async getStorageStats(): Promise<{
    itemCount: number;
    bytesUsed: number;
    totalBytes: number;
    percentUsed: number;
  }> {
    try {
      const data = await this.getAllCopiedTexts();
      const bytesUsed = await chrome.storage.local.getBytesInUse(null);

      // chrome.storage.local quota is unlimited in Manifest V3, but let's set a reasonable limit
      const totalBytes = 10 * 1024 * 1024; // 10MB
      const percentUsed = (bytesUsed / totalBytes) * 100;

      return {
        itemCount: data.items.length,
        bytesUsed,
        totalBytes,
        percentUsed,
      };
    } catch (error) {
      logger.error('Failed to get storage stats', error);
      return {
        itemCount: 0,
        bytesUsed: 0,
        totalBytes: 0,
        percentUsed: 0,
      };
    }
  }

  /**
   * Cleanup old items based on settings
   */
  async cleanupOldItems(): Promise<ExtensionResponse<number>> {
    try {
      const settings = await this.getSettings();

      if (!settings.autoCleanup) {
        return { success: true, data: 0 };
      }

      const data = await this.getAllCopiedTexts();
      const cutoffTime =
        Date.now() - settings.cleanupDays * 24 * 60 * 60 * 1000;

      const filteredItems = data.items.filter(
        (item) => item.timestamp > cutoffTime
      );

      const removedCount = data.items.length - filteredItems.length;

      if (removedCount > 0) {
        const updatedData: CopiedTextsData = {
          items: filteredItems,
          lastUpdated: Date.now(),
        };

        await chrome.storage.local.set({
          [STORAGE_KEYS.COPIED_TEXTS]: updatedData,
        });

        logger.info(`Cleaned up ${removedCount} old items`);
      }

      return { success: true, data: removedCount };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      logger.error('Failed to cleanup old items', error);
      return { success: false, error: errorMessage };
    }
  }
}

// Export singleton instance
export const storageManager = new StorageManager();
