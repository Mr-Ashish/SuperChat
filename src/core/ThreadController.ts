/**
 * ThreadController - Manages thread creation, hierarchy, and operations
 *
 * Key responsibilities:
 * 1. Create threads and sub-threads
 * 2. Maintain parent-child relationships
 * 3. Generate thread titles
 * 4. Persist to storage
 * 5. Handle thread promotion and deletion
 */

import {
  Thread,
  ThreadNode,
  CreateThreadOptions,
  UUID,
  Message,
  PlatformType,
} from '../types';
import { StorageManager } from '../storage/StorageManager';

/**
 * Thread hierarchy helper
 */
interface ThreadHierarchy {
  /** Root threads */
  roots: Thread[];

  /** All threads by ID */
  byId: Map<UUID, Thread>;

  /** Parent to children mapping */
  parentToChildren: Map<UUID, UUID[]>;

  /** Child to parent mapping */
  childToParent: Map<UUID, UUID>;
}

/**
 * ThreadController class
 *
 * Central controller for all thread operations
 */
export class ThreadController {
  /** Storage manager instance */
  private storage: StorageManager;

  /** In-memory thread cache */
  private threads: Map<UUID, Thread> = new Map();

  /** Thread hierarchy cache */
  private hierarchy: ThreadHierarchy = {
    roots: [],
    byId: new Map(),
    parentToChildren: new Map(),
    childToParent: new Map(),
  };

  /** Whether controller is initialized */
  private isInitialized = false;

  /**
   * Constructor
   *
   * @param storage Storage manager (defaults to singleton)
   */
  constructor(storage?: StorageManager) {
    this.storage = storage || StorageManager.getInstance();
  }

  /**
   * Initialize controller (load threads from storage)
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Load all threads from storage
      const threads = await this.storage.loadAllThreads();

      // Build in-memory cache and hierarchy
      threads.forEach(thread => {
        this.threads.set(thread.id, thread);
        this.hierarchy.byId.set(thread.id, thread);

        // Build hierarchy
        if (thread.parentId === null) {
          this.hierarchy.roots.push(thread);
        } else {
          this.hierarchy.childToParent.set(thread.id, thread.parentId);

          const siblings = this.hierarchy.parentToChildren.get(thread.parentId) || [];
          siblings.push(thread.id);
          this.hierarchy.parentToChildren.set(thread.parentId, siblings);
        }
      });

      this.isInitialized = true;
      console.log(`[ThreadController] Initialized with ${threads.length} threads`);
    } catch (error) {
      console.error('[ThreadController] Failed to initialize:', error);
      throw error;
    }
  }

  /**
   * Create a new thread
   *
   * @param options Thread creation options
   * @returns Created thread
   */
  async createThread(options: CreateThreadOptions): Promise<Thread> {
    const now = Date.now();

    // Generate unique ID
    const id = crypto.randomUUID();

    // Generate title (auto-generate from content or use provided)
    const title = options.title || this.generateTitle(
      options.initialMessage?.content || 'New Thread'
    );

    // Create thread object
    const thread: Thread = {
      id,
      title,
      messages: options.initialMessage ? [
        {
          id: crypto.randomUUID(),
          role: options.initialMessage.role,
          content: options.initialMessage.content,
          timestamp: now,
          metadata: options.initialMessage.metadata,
        },
      ] : [],
      parentId: options.parentId || null,
      childrenIds: [],
      platform: options.platform,
      createdAt: now,
      updatedAt: now,
      context: options.context,
    };

    // Update parent's children list if this is a sub-thread
    if (options.parentId) {
      const parent = this.threads.get(options.parentId);
      if (parent) {
        parent.childrenIds.push(id);
        parent.updatedAt = now;
        await this.storage.saveThread(parent);

        // Update hierarchy
        const siblings = this.hierarchy.parentToChildren.get(options.parentId) || [];
        siblings.push(id);
        this.hierarchy.parentToChildren.set(options.parentId, siblings);
        this.hierarchy.childToParent.set(id, options.parentId);
      }
    } else {
      // Root thread
      this.hierarchy.roots.push(thread);
    }

    // Add to cache
    this.threads.set(id, thread);
    this.hierarchy.byId.set(id, thread);

    // Save to storage (debounced)
    await this.storage.saveThread(thread);

    console.log(`[ThreadController] Created thread: ${id} (${title})`);

    return thread;
  }

  /**
   * Create a sub-chat from highlighted text
   *
   * This is the main entry point for creating sub-conversations
   *
   * @param parentId Parent thread ID
   * @param highlightedText Text that was highlighted
   * @param parentMessages Conversation history up to highlight
   * @param platform Platform type
   * @returns Created sub-thread
   */
  async createSubchat(
    parentId: UUID,
    highlightedText: string,
    parentMessages: Message[],
    platform: PlatformType
  ): Promise<Thread> {
    // Generate title from highlighted text
    const title = this.generateTitle(highlightedText);

    // Create system message explaining the sub-chat focus
    const systemMessage: Message = {
      id: crypto.randomUUID(),
      role: 'system',
      content: this.generateSubchatSystemMessage(highlightedText),
      timestamp: Date.now(),
    };

    // Create sub-thread
    const subThread = await this.createThread({
      parentId,
      title,
      platform,
      context: {
        highlightedText,
        parentMessages: this.truncateContext(parentMessages),
      },
      initialMessage: {
        role: 'system',
        content: systemMessage.content,
      },
    });

    console.log(`[ThreadController] Created sub-chat: ${subThread.id}`);

    return subThread;
  }

  /**
   * Get thread by ID
   *
   * @param threadId Thread ID
   * @returns Thread or null
   */
  getThread(threadId: UUID): Thread | null {
    return this.threads.get(threadId) || null;
  }

  /**
   * Get all threads
   *
   * @returns Array of all threads
   */
  getAllThreads(): Thread[] {
    return Array.from(this.threads.values());
  }

  /**
   * Get root threads (threads without parents)
   *
   * @returns Array of root threads
   */
  getRootThreads(): Thread[] {
    return this.hierarchy.roots;
  }

  /**
   * Get children of a thread
   *
   * @param parentId Parent thread ID
   * @returns Array of child threads
   */
  getChildren(parentId: UUID): Thread[] {
    const childIds = this.hierarchy.parentToChildren.get(parentId) || [];
    return childIds
      .map(id => this.threads.get(id))
      .filter((t): t is Thread => t !== undefined);
  }

  /**
   * Get parent of a thread
   *
   * @param threadId Thread ID
   * @returns Parent thread or null
   */
  getParent(threadId: UUID): Thread | null {
    const parentId = this.hierarchy.childToParent.get(threadId);
    return parentId ? this.threads.get(parentId) || null : null;
  }

  /**
   * Build thread tree (for hierarchy visualization)
   *
   * @param rootId Root thread ID
   * @returns Thread tree
   */
  buildThreadTree(rootId: UUID): ThreadNode | null {
    const thread = this.threads.get(rootId);
    if (!thread) return null;

    const buildNode = (thread: Thread, depth: number): ThreadNode => {
      const children = this.getChildren(thread.id).map(child =>
        buildNode(child, depth + 1)
      );

      return {
        thread,
        parent: null, // Will be set by parent
        children,
        depth,
      };
    };

    const root = buildNode(thread, 0);

    // Set parent references
    const setParents = (node: ThreadNode) => {
      node.children.forEach(child => {
        child.parent = node;
        setParents(child);
      });
    };

    setParents(root);

    return root;
  }

  /**
   * Get thread depth in hierarchy
   *
   * @param threadId Thread ID
   * @returns Depth (0 for root)
   */
  getThreadDepth(threadId: UUID): number {
    let depth = 0;
    let currentId: UUID | undefined = threadId;

    while (currentId) {
      const parentId = this.hierarchy.childToParent.get(currentId);
      if (!parentId) break;
      depth++;
      currentId = parentId;
    }

    return depth;
  }

  /**
   * Add message to thread
   *
   * @param threadId Thread ID
   * @param message Message to add
   */
  async addMessage(threadId: UUID, message: Message): Promise<void> {
    const thread = this.threads.get(threadId);
    if (!thread) {
      throw new Error(`Thread not found: ${threadId}`);
    }

    thread.messages.push(message);
    thread.updatedAt = Date.now();

    await this.storage.saveThread(thread);

    console.log(`[ThreadController] Added message to thread ${threadId}`);
  }

  /**
   * Delete thread and all children (recursive)
   *
   * @param threadId Thread ID to delete
   */
  async deleteThread(threadId: UUID): Promise<void> {
    const thread = this.threads.get(threadId);
    if (!thread) return;

    // Recursively delete children
    const children = this.getChildren(threadId);
    for (const child of children) {
      await this.deleteThread(child.id);
    }

    // Remove from parent's children list
    if (thread.parentId) {
      const parent = this.threads.get(thread.parentId);
      if (parent) {
        parent.childrenIds = parent.childrenIds.filter(id => id !== threadId);
        await this.storage.saveThread(parent);
      }
    }

    // Remove from cache and storage
    this.threads.delete(threadId);
    this.hierarchy.byId.delete(threadId);
    this.hierarchy.parentToChildren.delete(threadId);
    this.hierarchy.childToParent.delete(threadId);

    await this.storage.deleteThread(threadId);

    console.log(`[ThreadController] Deleted thread: ${threadId}`);
  }

  /**
   * Generate thread title from text
   *
   * @param text Source text
   * @returns Generated title
   */
  private generateTitle(text: string): string {
    // Take first 50 chars and trim to last word
    const maxLength = 50;
    let title = text.trim().substring(0, maxLength);

    if (text.length > maxLength) {
      // Trim to last complete word
      const lastSpace = title.lastIndexOf(' ');
      if (lastSpace > 0) {
        title = title.substring(0, lastSpace);
      }
      title += '...';
    }

    return title;
  }

  /**
   * Generate system message for sub-chat
   *
   * @param highlightedText Highlighted text
   * @returns System message content
   */
  private generateSubchatSystemMessage(highlightedText: string): string {
    return `This is a focused sub-conversation about: "${highlightedText}"\n\nThe previous conversation context is provided for reference. Please focus on exploring this specific topic in depth.`;
  }

  /**
   * Truncate context to prevent token overflow
   *
   * @param messages Message history
   * @returns Truncated messages
   */
  private truncateContext(messages: Message[]): Message[] {
    const MAX_CONTEXT_MESSAGES = 20;

    // Take last N messages (most recent context)
    return messages.slice(-MAX_CONTEXT_MESSAGES);
  }

  /**
   * Force flush all pending saves
   */
  async flush(): Promise<void> {
    await this.storage.forceFlush();
  }

  /**
   * Cleanup controller
   */
  cleanup(): void {
    this.threads.clear();
    this.hierarchy = {
      roots: [],
      byId: new Map(),
      parentToChildren: new Map(),
      childToParent: new Map(),
    };
    this.isInitialized = false;
  }
}

export default ThreadController;
