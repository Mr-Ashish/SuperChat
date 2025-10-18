/**
 * Provider abstraction for AI platforms (ChatGPT, Gemini)
 */

import { Message, PlatformType, UUID } from './thread';

/**
 * Authentication state
 */
export interface AuthState {
  /** Whether user is authenticated */
  isAuthenticated: boolean;

  /** Auth token (if available) */
  token?: string;

  /** User identifier */
  userId?: string;

  /** Expiration timestamp */
  expiresAt?: number;
}

/**
 * Conversation metadata from platform
 */
export interface ConversationMetadata {
  /** Platform conversation ID */
  conversationId: string;

  /** Model being used */
  model: string;

  /** Title from platform */
  title?: string;

  /** Last activity timestamp */
  lastActivityAt?: number;
}

/**
 * Message send options
 */
export interface SendMessageOptions {
  /** Thread ID for context */
  threadId: UUID;

  /** Message content */
  content: string;

  /** Parent message ID (for threading) */
  parentMessageId?: string;

  /** Additional context to include */
  context?: Message[];

  /** Callback for streaming responses */
  onProgress?: (chunk: string) => void;
}

/**
 * Message send result
 */
export interface SendMessageResult {
  /** Generated message ID from platform */
  messageId: string;

  /** Complete response content */
  content: string;

  /** Model used */
  model?: string;

  /** Token usage info */
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * AI Provider interface - unified abstraction for ChatGPT and Gemini
 *
 * All providers must implement this interface to ensure consistent behavior
 * across different AI platforms.
 */
export interface AIProvider {
  /** Platform name */
  readonly name: PlatformType;

  /** Provider version/API version */
  readonly version: string;

  /**
   * Initialize provider (detect auth, setup listeners, etc.)
   * @throws Error if platform is not supported or auth fails
   */
  initialize(): Promise<void>;

  /**
   * Clean up provider resources
   */
  cleanup(): void;

  /**
   * Check if user is authenticated
   */
  getAuthState(): Promise<AuthState>;

  /**
   * Get current conversation metadata from platform
   */
  getConversationMetadata(): Promise<ConversationMetadata | null>;

  /**
   * Get conversation history from platform
   * @param limit Maximum number of messages to retrieve
   */
  getConversationHistory(limit?: number): Promise<Message[]>;

  /**
   * Send message to AI platform
   * @param options Message send options
   * @returns Promise resolving to send result
   * @throws Error if send fails
   */
  sendMessage(options: SendMessageOptions): Promise<SendMessageResult>;

  /**
   * Check if provider supports a feature
   * @param feature Feature name
   */
  supportsFeature(feature: ProviderFeature): boolean;

  /**
   * Get DOM selectors for platform-specific elements
   */
  getSelectors(): ProviderSelectors;
}

/**
 * Provider feature flags
 */
export enum ProviderFeature {
  STREAMING = 'streaming',
  HISTORY_API = 'history_api',
  MESSAGE_EDITING = 'message_editing',
  CONVERSATION_EXPORT = 'conversation_export',
  CUSTOM_INSTRUCTIONS = 'custom_instructions',
}

/**
 * Platform-specific DOM selectors
 */
export interface ProviderSelectors {
  /** Message container selector */
  messageContainer: string;

  /** User message selector */
  userMessage: string;

  /** Assistant message selector */
  assistantMessage: string;

  /** Input textarea selector */
  inputTextarea: string;

  /** Send button selector */
  sendButton: string;

  /** Conversation container */
  conversationContainer: string;

  /** Loading indicator */
  loadingIndicator?: string;
}

/**
 * Provider factory configuration
 */
export interface ProviderConfig {
  /** Enable debug logging */
  debug?: boolean;

  /** Timeout for initialization (ms) */
  initTimeout?: number;

  /** Retry attempts for failed operations */
  retryAttempts?: number;

  /** Custom selectors override */
  customSelectors?: Partial<ProviderSelectors>;
}

/**
 * Provider error types
 */
export enum ProviderErrorType {
  NOT_AUTHENTICATED = 'not_authenticated',
  UNSUPPORTED_PLATFORM = 'unsupported_platform',
  INITIALIZATION_FAILED = 'initialization_failed',
  SEND_MESSAGE_FAILED = 'send_message_failed',
  NETWORK_ERROR = 'network_error',
  RATE_LIMIT = 'rate_limit',
  UNKNOWN = 'unknown',
}

/**
 * Provider error class
 */
export class ProviderError extends Error {
  constructor(
    public readonly type: ProviderErrorType,
    message: string,
    public readonly originalError?: Error
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
