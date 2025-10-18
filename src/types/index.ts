/**
 * Type definitions for ThreadFlow extension
 */

// ============================================================================
// ThreadFlow Types (Thread-based conversation system)
// ============================================================================

// Thread types
export type {
  UUID,
  PlatformType,
  MessageRole,
  Message,
  Thread,
  ThreadNode,
  CreateThreadOptions,
  UpdateThreadPayload,
  ExportFormat,
  ExportOptions,
} from './thread';

// Provider types
export type {
  AuthState,
  ConversationMetadata,
  SendMessageOptions,
  SendMessageResult,
  AIProvider,
  ProviderSelectors,
  ProviderConfig,
} from './provider';

export {
  ProviderFeature,
  ProviderErrorType,
  ProviderError,
} from './provider';

// State types
export type {
  ThreadsState,
  ThreadHierarchyIndex,
  UIState,
  ToastNotification,
  SettingsState,
  RootState,
  ThunkAPI,
} from './state';

export {
  ThreadsErrorType,
  SidebarTab,
  ToastType,
  ThemeMode,
  ShortcutAction,
} from './state';

// ============================================================================
// Legacy Types (Existing copied text functionality)
// ============================================================================

// Source platform for copied text
export type Platform = 'chatgpt' | 'gemini';

// Storage keys used in chrome.storage.local
export const STORAGE_KEYS = {
  COPIED_TEXTS: 'copied_texts',
  SETTINGS: 'settings',
} as const;

// Individual copied text snippet
export interface CopiedText {
  id: string; // Unique identifier (UUID)
  text: string; // The copied text content
  platform: Platform; // Source platform
  url: string; // URL where text was copied from
  timestamp: number; // Unix timestamp (Date.now())
  conversationId?: string; // Optional conversation ID from platform
  characterCount: number; // Length of text
}

// Collection of all copied texts
export interface CopiedTextsData {
  items: CopiedText[];
  lastUpdated: number;
}

// User settings
export interface UserSettings {
  maxStoredItems: number; // Maximum number of items to store
  autoCleanup: boolean; // Auto-delete old items
  cleanupDays: number; // Days to keep items
  showNotifications: boolean; // Show copy confirmation
}

// Default settings
export const DEFAULT_SETTINGS: UserSettings = {
  maxStoredItems: 100,
  autoCleanup: false,
  cleanupDays: 30,
  showNotifications: true,
};

// Message types for communication between content scripts and background
export const MessageType = {
  COPY_TEXT: 'COPY_TEXT',
  GET_COPIED_TEXTS: 'GET_COPIED_TEXTS',
  DELETE_TEXT: 'DELETE_TEXT',
  CLEAR_ALL: 'CLEAR_ALL',
  GET_SETTINGS: 'GET_SETTINGS',
  UPDATE_SETTINGS: 'UPDATE_SETTINGS',
};

// Message structure for extension communication
export interface ExtensionMessage<T = unknown> {
  type: keyof typeof MessageType;
  payload?: T;
}

// Copy text message payload
export interface CopyTextPayload {
  text: string;
  platform: Platform;
  url: string;
  conversationId?: string;
}

// Response structure
export interface ExtensionResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

// DOM selector types for different platforms
export interface PlatformSelectors {
  messageContainer: string;
  messageText: string;
  userMessage: string;
  assistantMessage: string;
}

// Platform-specific configurations
export const PLATFORM_CONFIG: Record<Platform, PlatformSelectors> = {
  chatgpt: {
    messageContainer: '[data-message-author-role]',
    messageText: '.markdown',
    userMessage: '[data-message-author-role="user"]',
    assistantMessage: '[data-message-author-role="assistant"]',
  },
  gemini: {
    messageContainer: '.conversation-turn',
    messageText: '.model-response-text',
    userMessage: '.user-query',
    assistantMessage: '.model-response',
  },
};

// Logger levels
export const LogLevel = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
};
