/**
 * GeminiProvider - Gemini-specific implementation
 *
 * Handles:
 * 1. Gemini authentication detection
 * 2. Message sending via Gemini UI
 * 3. Conversation history extraction
 * 4. Gemini-specific DOM selectors
 */

import type {
  PlatformType,
  ProviderConfig,
  ProviderSelectors,
  AuthState,
  ConversationMetadata,
  SendMessageOptions,
  SendMessageResult,
  Message,
} from '../types';
import { ProviderError, ProviderErrorType } from '../types';
import { BaseProvider } from './BaseProvider';

/**
 * Gemini DOM selectors
 *
 * Note: These selectors may change as Gemini updates their UI
 * Monitor for breakage and update as needed
 */
const GEMINI_SELECTORS: ProviderSelectors = {
  messageContainer: '.conversation-turn',
  userMessage: '.user-query',
  assistantMessage: '.model-response',
  inputTextarea: 'rich-textarea',
  sendButton: '[aria-label*="Send"]',
  conversationContainer: 'main',
  loadingIndicator: '.loading-indicator',
};

/**
 * GeminiProvider class
 *
 * Implementation of AIProvider for Gemini platform
 */
export class GeminiProvider extends BaseProvider {
  readonly name: PlatformType = 'gemini';
  readonly version = '1.0.0';

  /**
   * Initialize Gemini provider
   *
   * Steps:
   * 1. Verify we're on Gemini
   * 2. Check authentication
   * 3. Wait for UI to load
   * 4. Setup observers
   */
  async initialize(): Promise<void> {
    this.log('Initializing Gemini provider...');

    try {
      // Verify hostname
      if (
        !window.location.hostname.includes('gemini.google.com') &&
        !window.location.hostname.includes('bard.google.com')
      ) {
        throw new Error('Not on Gemini domain');
      }

      // Check authentication (warn but don't fail)
      const authState = await this.getAuthState();
      if (!authState.isAuthenticated) {
        this.log('User may not be authenticated with Gemini', 'warn');
        // Don't throw - allow initialization to continue for testing
      }

      // Wait for main UI to load
      await this.waitForElement(
        GEMINI_SELECTORS.conversationContainer,
        this.config.initTimeout
      );

      this.isInitialized = true;
      this.log('Gemini provider initialized successfully');
    } catch (error) {
      throw new ProviderError(
        ProviderErrorType.INITIALIZATION_FAILED,
        'Failed to initialize Gemini provider',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Get authentication state
   *
   * Gemini uses Google account authentication
   */
  async getAuthState(): Promise<AuthState> {
    // Check for Google account indicator (profile picture/menu)
    const accountMenu = document.querySelector('[aria-label*="Google Account"]');

    // Check for sign-in button
    const signInButton = document.querySelector('[aria-label*="Sign in"]');

    const isAuthenticated = !!accountMenu && !signInButton;

    return {
      isAuthenticated,
      // Note: Gemini doesn't expose tokens in the DOM
      // We rely on existing Google session cookies
    };
  }

  /**
   * Get conversation metadata
   *
   * TODO: Extract conversation ID, model, title from Gemini UI
   */
  async getConversationMetadata(): Promise<ConversationMetadata | null> {
    this.assertInitialized();

    this.log('getConversationMetadata() - Stub implementation');

    // Stub implementation
    // In future, parse URL for conversation ID and scrape UI for model info
    return null;
  }

  /**
   * Get conversation history
   *
   * Extracts all messages from the current Gemini conversation
   */
  async getConversationHistory(limit?: number): Promise<Message[]> {
    this.assertInitialized();

    try {
      this.log(`Getting conversation history (limit=${limit})...`);

      // Query all conversation turn containers
      const turnElements = this.querySelectorAll(GEMINI_SELECTORS.messageContainer);

      if (turnElements.length === 0) {
        this.log('No conversation turns found', 'warn');
        return [];
      }

      this.log(`Found ${turnElements.length} conversation turns`);

      const messages: Message[] = [];

      for (let i = 0; i < turnElements.length; i++) {
        const turnElement = turnElements[i];

        // Check if it's a user query
        const userQuery = turnElement.querySelector(GEMINI_SELECTORS.userMessage);
        const modelResponse = turnElement.querySelector(GEMINI_SELECTORS.assistantMessage);

        // Extract user message if present
        if (userQuery) {
          const content = this.extractTextContent(userQuery);

          if (content && content.trim().length > 0) {
            messages.push({
              id: `gemini-user-${i}`,
              role: 'user',
              content: content.trim(),
              timestamp: Date.now(),
              metadata: {},
            });
          }
        }

        // Extract model response if present
        if (modelResponse) {
          const content = this.extractTextContent(modelResponse);

          if (content && content.trim().length > 0) {
            messages.push({
              id: `gemini-assistant-${i}`,
              role: 'assistant',
              content: content.trim(),
              timestamp: Date.now(),
              metadata: {},
            });
          }
        }
      }

      this.log(`Extracted ${messages.length} messages from conversation`);

      // Apply limit if specified
      if (limit && limit > 0) {
        const limited = messages.slice(-limit);
        this.log(`Applied limit: ${messages.length} → ${limited.length} messages`);
        return limited;
      }

      return messages;

    } catch (error) {
      this.log('Failed to get conversation history', 'error');
      console.error('[GeminiProvider] Error getting conversation history:', error);
      return [];
    }
  }

  /**
   * Extract text content from element while preserving structure
   *
   * Handles Gemini's specific formatting
   */
  private extractTextContent(element: Element): string {
    // Clone to avoid modifying DOM
    const clone = element.cloneNode(true) as Element;

    // Handle code blocks
    const codeBlocks = clone.querySelectorAll('pre, code');
    codeBlocks.forEach((block) => {
      const code = block.textContent || '';
      if (code.trim().length > 0) {
        block.textContent = `\`\`\`\n${code}\n\`\`\``;
      }
    });

    // Get text content
    let text = clone.textContent || '';

    // Clean up whitespace
    text = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');

    return text;
  }

  /**
   * Send message to Gemini
   *
   * TODO: Inject message into textarea and trigger send
   */
  async sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
    this.assertInitialized();

    this.log(
      `sendMessage() - Stub implementation. Message: ${options.content.substring(0, 50)}...`
    );

    // Stub implementation
    // In future:
    // 1. Find rich-textarea element
    // 2. Set content
    // 3. Trigger input events
    // 4. Click send button
    // 5. Wait for response
    // 6. Extract response from DOM

    throw new ProviderError(
      ProviderErrorType.SEND_MESSAGE_FAILED,
      'sendMessage() not yet implemented'
    );
  }

  /**
   * Get Gemini DOM selectors
   */
  getSelectors(): ProviderSelectors {
    return {
      ...GEMINI_SELECTORS,
      ...this.config.customSelectors,
    };
  }
}

export default GeminiProvider;
