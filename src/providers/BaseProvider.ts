/**
 * BaseProvider - Abstract base class for AI providers
 *
 * Implements common functionality shared by all providers:
 * 1. Configuration management
 * 2. Retry logic with exponential backoff
 * 3. Common error handling
 * 4. Event listener cleanup
 * 5. Feature flag management
 */

import {
  AIProvider,
  PlatformType,
  ProviderConfig,
  ProviderSelectors,
  ProviderFeature,
  AuthState,
  ConversationMetadata,
  SendMessageOptions,
  SendMessageResult,
  Message,
  ProviderError,
  ProviderErrorType,
} from '../types';

/**
 * Default provider configuration
 */
const DEFAULT_CONFIG: Required<ProviderConfig> = {
  debug: false,
  initTimeout: 5000, // 5 seconds
  retryAttempts: 3,
  customSelectors: {},
};

/**
 * BaseProvider abstract class
 *
 * All provider implementations (ChatGPT, Gemini) extend this class
 */
export abstract class BaseProvider implements AIProvider {
  /** Provider configuration */
  protected readonly config: Required<ProviderConfig>;

  /** Whether provider is initialized */
  protected isInitialized = false;

  /** Event listeners to clean up */
  protected listeners: Array<{
    element: EventTarget;
    event: string;
    handler: EventListener;
  }> = [];

  /**
   * Constructor
   *
   * @param config Provider configuration
   */
  constructor(config?: ProviderConfig) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Platform name (implemented by subclass)
   */
  abstract readonly name: PlatformType;

  /**
   * Provider version (implemented by subclass)
   */
  abstract readonly version: string;

  /**
   * Initialize provider (implemented by subclass)
   */
  abstract initialize(): Promise<void>;

  /**
   * Get authentication state (implemented by subclass)
   */
  abstract getAuthState(): Promise<AuthState>;

  /**
   * Get conversation metadata (implemented by subclass)
   */
  abstract getConversationMetadata(): Promise<ConversationMetadata | null>;

  /**
   * Get conversation history (implemented by subclass)
   */
  abstract getConversationHistory(limit?: number): Promise<Message[]>;

  /**
   * Send message (implemented by subclass)
   */
  abstract sendMessage(options: SendMessageOptions): Promise<SendMessageResult>;

  /**
   * Get DOM selectors (implemented by subclass)
   */
  abstract getSelectors(): ProviderSelectors;

  /**
   * Cleanup provider resources
   *
   * Removes all event listeners and clears state
   */
  cleanup(): void {
    // Remove all event listeners
    this.listeners.forEach(({ element, event, handler }) => {
      element.removeEventListener(event, handler);
    });

    this.listeners = [];
    this.isInitialized = false;

    this.log('Cleaned up provider resources');
  }

  /**
   * Check if provider supports a feature
   *
   * Default implementation - override in subclass for platform-specific features
   *
   * @param _feature Feature to check
   * @returns Whether feature is supported
   */
  supportsFeature(_feature: ProviderFeature): boolean {
    // Default: all features supported
    // Subclasses can override to disable specific features
    return true;
  }

  /**
   * Add event listener with cleanup tracking
   *
   * @param element Element to listen on
   * @param event Event name
   * @param handler Event handler
   */
  protected addListener(
    element: EventTarget,
    event: string,
    handler: EventListener
  ): void {
    element.addEventListener(event, handler);
    this.listeners.push({ element, event, handler });
  }

  /**
   * Wait for element to appear in DOM
   *
   * @param selector CSS selector
   * @param timeout Timeout in milliseconds
   * @returns Promise resolving to element
   */
  protected waitForElement<T extends Element>(
    selector: string,
    timeout = 5000
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      // Check if element already exists
      const existing = document.querySelector<T>(selector);
      if (existing) {
        resolve(existing);
        return;
      }

      // Setup timeout
      const timer = setTimeout(() => {
        observer.disconnect();
        reject(
          new Error(`Element not found: ${selector} (timeout: ${timeout}ms)`)
        );
      }, timeout);

      // Setup MutationObserver
      const observer = new MutationObserver(() => {
        const element = document.querySelector<T>(selector);
        if (element) {
          clearTimeout(timer);
          observer.disconnect();
          resolve(element);
        }
      });

      // Start observing
      observer.observe(document.body, {
        childList: true,
        subtree: true,
      });
    });
  }

  /**
   * Retry operation with exponential backoff
   *
   * @param operation Function to retry
   * @param maxAttempts Maximum retry attempts
   * @param baseDelay Base delay in milliseconds
   * @returns Promise resolving to operation result
   */
  protected async retry<T>(
    operation: () => Promise<T>,
    maxAttempts = this.config.retryAttempts,
    baseDelay = 1000
  ): Promise<T> {
    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Don't retry on last attempt
        if (attempt === maxAttempts) {
          break;
        }

        // Calculate exponential backoff delay
        const delay = baseDelay * Math.pow(2, attempt - 1);

        this.log(
          `Retry attempt ${attempt}/${maxAttempts} after ${delay}ms`,
          'warn'
        );

        // Wait before retrying
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    throw new ProviderError(
      ProviderErrorType.UNKNOWN,
      `Operation failed after ${maxAttempts} attempts`,
      lastError
    );
  }

  /**
   * Log message (respects debug config)
   *
   * @param message Message to log
   * @param level Log level
   */
  protected log(
    message: string,
    level: 'log' | 'warn' | 'error' = 'log'
  ): void {
    if (this.config.debug) {
      const prefix = `[${this.name}Provider]`;
      console[level](prefix, message);
    }
  }

  /**
   * Validate initialization
   *
   * @throws ProviderError if not initialized
   */
  protected assertInitialized(): void {
    if (!this.isInitialized) {
      throw new ProviderError(
        ProviderErrorType.INITIALIZATION_FAILED,
        'Provider not initialized. Call initialize() first.'
      );
    }
  }

  /**
   * Get element with retry
   *
   * @param selector CSS selector
   * @returns Element or null
   */
  protected async getElement<T extends Element>(
    selector: string
  ): Promise<T | null> {
    try {
      return await this.waitForElement<T>(selector, 2000);
    } catch {
      return null;
    }
  }

  /**
   * Safely query selector (returns null on error)
   *
   * @param selector CSS selector
   * @returns Element or null
   */
  protected querySelector<T extends Element>(selector: string): T | null {
    try {
      return document.querySelector<T>(selector);
    } catch (error) {
      this.log(`Failed to query selector: ${selector}`, 'error');
      return null;
    }
  }

  /**
   * Safely query all selectors
   *
   * @param selector CSS selector
   * @returns Array of elements
   */
  protected querySelectorAll<T extends Element>(selector: string): T[] {
    try {
      return Array.from(document.querySelectorAll<T>(selector));
    } catch (error) {
      this.log(`Failed to query selector: ${selector}`, 'error');
      return [];
    }
  }
}

export default BaseProvider;
