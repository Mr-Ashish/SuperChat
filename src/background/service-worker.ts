/**
 * Background Service Worker - Handles extension lifecycle and message passing
 * Runs in the background and coordinates between content scripts and popup
 */

import { storageManager } from '@storage/storage-manager';
import { logger } from '@utils/logger';
import type {
  ExtensionMessage,
  CopyTextPayload,
  ExtensionResponse,
  UserSettings,
} from '../types/index';
import { MessageType } from '../types/index';

// Listen for extension installation
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    logger.info('Extension installed');
    // Initialize default settings
    storageManager.getSettings();
  } else if (details.reason === 'update') {
    logger.info('Extension updated', {
      version: chrome.runtime.getManifest().version,
    });
  }
});

// Listen for messages from content scripts and popup
chrome.runtime.onMessage.addListener(
  (
    message: ExtensionMessage,
    sender: chrome.runtime.MessageSender,
    sendResponse: (response: ExtensionResponse) => void
  ) => {
    logger.debug('Received message', {
      type: message.type,
      sender: sender.tab?.url,
    });

    // Handle messages asynchronously
    handleMessage(message, sender)
      .then((response) => sendResponse(response))
      .catch((error) => {
        logger.error('Error handling message', error);
        sendResponse({
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      });

    // Return true to indicate we'll send response asynchronously
    return true;
  }
);

/**
 * Handle different message types
 */
async function handleMessage(
  message: ExtensionMessage,
  sender: chrome.runtime.MessageSender
): Promise<ExtensionResponse> {
  console.log('handleMessage', message, sender);
  switch (message.type) {
    case MessageType.COPY_TEXT:
      return handleCopyText(message.payload as CopyTextPayload);

    case MessageType.GET_COPIED_TEXTS: {
      const data = await storageManager.getAllCopiedTexts();
      return { success: true, data };
    }

    case MessageType.DELETE_TEXT: {
      const { id } = message.payload as { id: string };
      return storageManager.deleteCopiedText(id);
    }

    case MessageType.CLEAR_ALL:
      return storageManager.clearAllCopiedTexts();

    case MessageType.GET_SETTINGS: {
      const settings = await storageManager.getSettings();
      return { success: true, data: settings };
    }

    case MessageType.UPDATE_SETTINGS:
      return storageManager.updateSettings(
        message.payload as unknown as Partial<UserSettings>
      );

    default:
      return {
        success: false,
        error: `Unknown message type: ${message.type}`,
      };
  }
}

/**
 * Handle copying text from content script
 */
async function handleCopyText(
  payload: CopyTextPayload
): Promise<ExtensionResponse> {
  try {
    // Create copied text object
    const copiedText = {
      id: crypto.randomUUID(),
      text: payload.text,
      platform: payload.platform,
      url: payload.url,
      timestamp: Date.now(),
      conversationId: payload.conversationId,
      characterCount: payload.text.length,
    };

    // Save to storage
    const result = await storageManager.saveCopiedText(copiedText);

    if (result.success) {
      // Show notification if enabled
      const settings = await storageManager.getSettings();
      if (settings.showNotifications) {
        await showCopyNotification(copiedText.text);
      }

      logger.info('Text copied successfully', {
        id: copiedText.id,
        platform: copiedText.platform,
        length: copiedText.characterCount,
      });
    }

    return result;
  } catch (error) {
    logger.error('Failed to copy text', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Show notification when text is copied
 */
async function showCopyNotification(text: string): Promise<void> {
  try {
    const preview = text.length > 50 ? text.substring(0, 50) + '...' : text;

    await chrome.notifications.create({
      type: 'basic',
      iconUrl: chrome.runtime.getURL('icons/icon-48.png'),
      title: 'Text Copied',
      message: preview,
      priority: 0,
    });
  } catch (error) {
    logger.warn('Failed to show notification', error);
  }
}

// Cleanup old items periodically (every hour)
setInterval(async () => {
  const result = await storageManager.cleanupOldItems();
  if (result.success && result.data && result.data > 0) {
    logger.info(`Auto-cleanup removed ${result.data} old items`);
  }
}, 60 * 60 * 1000); // 1 hour

// Log service worker startup
logger.info('Background service worker started');
