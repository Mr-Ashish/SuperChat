/**
 * Core data types for ThreadFlow extension
 */

/**
 * Unique identifier for threads and messages
 */
export type UUID = string;

/**
 * Supported AI platforms
 */
export type PlatformType = 'chatgpt' | 'gemini';

/**
 * Message role in conversation
 */
export type MessageRole = 'user' | 'assistant' | 'system';

/**
 * Individual message in a thread
 */
export interface Message {
  /** Unique message identifier */
  readonly id: UUID;

  /** Message role */
  role: MessageRole;

  /** Message content (sanitized) */
  content: string;

  /** Timestamp when message was created */
  timestamp: number;

  /** Optional metadata */
  metadata?: {
    /** Token count estimate */
    tokenCount?: number;

    /** Model used for response */
    model?: string;

    /** Whether this message was edited */
    edited?: boolean;
  };
}

/**
 * Thread representing a conversation or sub-conversation
 */
export interface Thread {
  /** Unique thread identifier */
  readonly id: UUID;

  /** Thread title (auto-generated or user-set) */
  title: string;

  /** Messages in this thread */
  messages: Message[];

  /** Parent thread ID (null for root threads) */
  parentId: UUID | null;

  /** Child thread IDs */
  childrenIds: UUID[];

  /** Platform where thread was created */
  platform: PlatformType;

  /** Timestamp when thread was created */
  createdAt: number;

  /** Timestamp when thread was last updated */
  updatedAt: number;

  /** Context from parent conversation (for sub-chats) */
  context?: {
    /** Highlighted text that triggered sub-chat */
    highlightedText?: string;

    /** Conversation history up to highlight point */
    parentMessages?: Message[];

    /** Summary if context was truncated */
    summary?: string;
  };

  /** UI state */
  uiState?: {
    /** Whether thread is expanded in sidebar */
    isExpanded?: boolean;

    /** Whether thread is pinned */
    isPinned?: boolean;

    /** Custom color/tag */
    color?: string;
  };
}

/**
 * Thread hierarchy node for tree operations
 */
export interface ThreadNode {
  /** Thread data */
  thread: Thread;

  /** Parent node reference */
  parent: ThreadNode | null;

  /** Child node references */
  children: ThreadNode[];

  /** Depth in hierarchy (0 for root) */
  depth: number;
}

/**
 * Thread creation options
 */
export interface CreateThreadOptions {
  /** Parent thread ID (if creating sub-chat) */
  parentId?: UUID;

  /** Initial title */
  title?: string;

  /** Platform */
  platform: PlatformType;

  /** Context for sub-chat */
  context?: {
    highlightedText?: string;
    parentMessages?: Message[];
  };

  /** Initial message */
  initialMessage?: Omit<Message, 'id' | 'timestamp'>;
}

/**
 * Thread update payload
 */
export interface UpdateThreadPayload {
  /** Thread ID to update */
  threadId: UUID;

  /** Fields to update */
  updates: Partial<Omit<Thread, 'id' | 'createdAt'>>;
}

/**
 * Export format options
 */
export type ExportFormat = 'json' | 'markdown';

/**
 * Export options
 */
export interface ExportOptions {
  /** Format to export */
  format: ExportFormat;

  /** Thread IDs to export (empty = all) */
  threadIds?: UUID[];

  /** Include hierarchy */
  includeHierarchy?: boolean;

  /** Include metadata */
  includeMetadata?: boolean;
}
