/**
 * StorageManager - Handles all chrome.storage.local operations for ThreadFlow
 *
 * Key responsibilities:
 * 1. Type-safe storage operations
 * 2. Debounced auto-save to prevent performance issues
 * 3. Quota monitoring and warnings
 * 4. Thread serialization/deserialization
 * 5. Batch operations for efficiency
 */

import type { Thread, UUID } from '../types';

/**
 * Storage keys used in chrome.storage.local
 */
const STORAGE_KEYS = {
  /** All threads indexed by ID: { [threadId]: Thread } */
  THREADS: 'threadflow_threads',

  /** Thread hierarchy index for fast lookups */
  HIERARCHY: 'threadflow_hierarchy',

  /** User settings */
  SETTINGS: 'threadflow_settings',

  /** Metadata (last sync, version, etc.) */
  METADATA: 'threadflow_metadata',
} as const;

/**
 * Storage metadata
 */
interface StorageMetadata {
  /** Schema version for migrations */
  version: number;

  /** Last time storage was synced */
  lastSyncedAt: number;

  /** Total thread count */
  threadCount: number;
}

/**
 * Storage quota information
 */
interface StorageQuota {
  /** Bytes used */
  usedBytes: number;

  /** Total bytes available (usually unlimited for local) */
  totalBytes: number;

  /** Percentage used (0-1) */
  percentUsed: number;

  /** Whether quota warning should be shown */
  shouldWarn: boolean;
}

/**
 * StorageManager class
 *
 * Singleton pattern - use getInstance() to get the instance
 */
export class StorageManager {
  private static instance: StorageManager | null = null;

  /** Debounce timer for auto-save */
  private saveTimer: NodeJS.Timeout | null = null;

  /** Pending saves queue */
  private pendingSaves: Map<UUID, Thread> = new Map();

  /** Debounce delay in milliseconds */
  private readonly SAVE_DEBOUNCE_MS = 2000;

  /** Quota warning threshold (80%) */
  private readonly QUOTA_WARN_THRESHOLD = 0.8;

  /** Quota critical threshold (95%) */
  private readonly QUOTA_CRITICAL_THRESHOLD = 0.95;

  /**
   * Private constructor (singleton pattern)
   */
  private constructor() {
    // Initialize storage on first use
    this.initialize();
  }

  /**
   * Get singleton instance
   */
  static getInstance(): StorageManager {
    if (!StorageManager.instance) {
      StorageManager.instance = new StorageManager();
    }
    return StorageManager.instance;
  }

  /**
   * Initialize storage (create default structure if needed)
   */
  private async initialize(): Promise<void> {
    try {
      const metadata = await this.getMetadata();

      // First time setup
      if (!metadata) {
        await this.setMetadata({
          version: 1,
          lastSyncedAt: Date.now(),
          threadCount: 0,
        });

        // Initialize empty threads storage
        await chrome.storage.local.set({
          [STORAGE_KEYS.THREADS]: {},
          [STORAGE_KEYS.HIERARCHY]: {
            parentToChildren: {},
            childToParent: {},
            depthCache: {},
          },
        });
      }
    } catch (error) {
      console.error('[StorageManager] Initialization failed:', error);
      throw new Error('Failed to initialize storage');
    }
  }

  /**
   * Get storage metadata
   */
  private async getMetadata(): Promise<StorageMetadata | null> {
    const result = await chrome.storage.local.get(STORAGE_KEYS.METADATA);
    return result[STORAGE_KEYS.METADATA] || null;
  }

  /**
   * Set storage metadata
   */
  private async setMetadata(metadata: StorageMetadata): Promise<void> {
    await chrome.storage.local.set({
      [STORAGE_KEYS.METADATA]: metadata,
    });
  }

  /**
   * Get current storage quota information
   *
   * Chrome gives unlimited quota for local storage, but we still monitor it
   */
  async getQuota(): Promise<StorageQuota> {
    try {
      // Get bytes in use
      const bytesInUse = await chrome.storage.local.getBytesInUse();

      // Chrome local storage has no hard limit, but we estimate based on typical limits
      const ESTIMATED_MAX_BYTES = 10 * 1024 * 1024; // 10MB estimate

      const percentUsed = bytesInUse / ESTIMATED_MAX_BYTES;

      return {
        usedBytes: bytesInUse,
        totalBytes: ESTIMATED_MAX_BYTES,
        percentUsed,
        shouldWarn: percentUsed >= this.QUOTA_WARN_THRESHOLD,
      };
    } catch (error) {
      console.error('[StorageManager] Failed to get quota:', error);
      throw error;
    }
  }

  /**
   * Save a single thread (debounced)
   *
   * This queues the save and batches it with other saves within the debounce window
   */
  async saveThread(thread: Thread): Promise<void> {
    // Add to pending saves
    this.pendingSaves.set(thread.id, thread);

    // Clear existing timer
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
    }

    // Set new timer to flush after debounce delay
    this.saveTimer = setTimeout(() => {
      this.flushPendingSaves();
    }, this.SAVE_DEBOUNCE_MS);
  }

  /**
   * Save multiple threads at once (batched, immediate)
   */
  async saveThreads(threads: Thread[]): Promise<void> {
    try {
      // Get existing threads
      const result = await chrome.storage.local.get(STORAGE_KEYS.THREADS);
      const existingThreads = result[STORAGE_KEYS.THREADS] || {};

      // Merge new threads
      const updatedThreads = { ...existingThreads };
      threads.forEach((thread) => {
        updatedThreads[thread.id] = thread;
      });

      // Save to storage
      await chrome.storage.local.set({
        [STORAGE_KEYS.THREADS]: updatedThreads,
      });

      // Update metadata
      const metadata = await this.getMetadata();
      if (metadata) {
        metadata.lastSyncedAt = Date.now();
        metadata.threadCount = Object.keys(updatedThreads).length;
        await this.setMetadata(metadata);
      }

      console.log(`[StorageManager] Saved ${threads.length} threads`);
    } catch (error) {
      console.error('[StorageManager] Failed to save threads:', error);
      throw new Error('Failed to save threads to storage');
    }
  }

  /**
   * Flush pending saves (called by debounce timer)
   */
  private async flushPendingSaves(): Promise<void> {
    if (this.pendingSaves.size === 0) return;

    const threadsToSave = Array.from(this.pendingSaves.values());
    this.pendingSaves.clear();
    this.saveTimer = null;

    try {
      await this.saveThreads(threadsToSave);
      console.log(
        `[StorageManager] Flushed ${threadsToSave.length} pending saves`
      );
    } catch (error) {
      console.error('[StorageManager] Failed to flush pending saves:', error);
      // Re-queue failed saves
      threadsToSave.forEach((thread) => {
        this.pendingSaves.set(thread.id, thread);
      });
    }
  }

  /**
   * Load a single thread by ID
   */
  async loadThread(threadId: UUID): Promise<Thread | null> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.THREADS);
      const threads = result[STORAGE_KEYS.THREADS] || {};
      return threads[threadId] || null;
    } catch (error) {
      console.error(
        `[StorageManager] Failed to load thread ${threadId}:`,
        error
      );
      return null;
    }
  }

  /**
   * Load all threads
   */
  async loadAllThreads(): Promise<Thread[]> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.THREADS);
      const threads = result[STORAGE_KEYS.THREADS] || {};
      return Object.values(threads);
    } catch (error) {
      console.error('[StorageManager] Failed to load threads:', error);
      throw new Error('Failed to load threads from storage');
    }
  }

  /**
   * Delete a thread by ID
   */
  async deleteThread(threadId: UUID): Promise<void> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.THREADS);
      const threads = result[STORAGE_KEYS.THREADS] || {};

      delete threads[threadId];

      await chrome.storage.local.set({
        [STORAGE_KEYS.THREADS]: threads,
      });

      // Update metadata
      const metadata = await this.getMetadata();
      if (metadata) {
        metadata.threadCount = Object.keys(threads).length;
        metadata.lastSyncedAt = Date.now();
        await this.setMetadata(metadata);
      }

      console.log(`[StorageManager] Deleted thread ${threadId}`);
    } catch (error) {
      console.error(
        `[StorageManager] Failed to delete thread ${threadId}:`,
        error
      );
      throw new Error('Failed to delete thread');
    }
  }

  /**
   * Delete multiple threads
   */
  async deleteThreads(threadIds: UUID[]): Promise<void> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.THREADS);
      const threads = result[STORAGE_KEYS.THREADS] || {};

      threadIds.forEach((id) => delete threads[id]);

      await chrome.storage.local.set({
        [STORAGE_KEYS.THREADS]: threads,
      });

      console.log(`[StorageManager] Deleted ${threadIds.length} threads`);
    } catch (error) {
      console.error('[StorageManager] Failed to delete threads:', error);
      throw new Error('Failed to delete threads');
    }
  }

  /**
   * Clear all threads (use with caution!)
   */
  async clearAllThreads(): Promise<void> {
    try {
      await chrome.storage.local.set({
        [STORAGE_KEYS.THREADS]: {},
        [STORAGE_KEYS.HIERARCHY]: {
          parentToChildren: {},
          childToParent: {},
          depthCache: {},
        },
      });

      const metadata = await this.getMetadata();
      if (metadata) {
        metadata.threadCount = 0;
        metadata.lastSyncedAt = Date.now();
        await this.setMetadata(metadata);
      }

      console.log('[StorageManager] Cleared all threads');
    } catch (error) {
      console.error('[StorageManager] Failed to clear threads:', error);
      throw new Error('Failed to clear threads');
    }
  }

  /**
   * Force immediate flush of pending saves (useful before page unload)
   */
  async forceFlush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    await this.flushPendingSaves();
  }
}

// Export singleton instance
export default StorageManager.getInstance();
