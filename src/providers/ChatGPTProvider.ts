/**
 * ChatGPTProvider - ChatGPT-specific implementation
 *
 * Handles:
 * 1. ChatGPT authentication detection
 * 2. Message sending via ChatGPT API (fetch interception)
 * 3. Conversation history extraction
 * 4. ChatGPT-specific DOM selectors
 */

import {
  PlatformType,
  ProviderConfig,
  ProviderSelectors,
  AuthState,
  ConversationMetadata,
  SendMessageOptions,
  SendMessageResult,
  Message,
  ProviderError,
  ProviderErrorType,
} from '../types';
import { BaseProvider } from './BaseProvider';
import { authManager } from '@content/chatgpt/api/auth';
import { conversationAPI } from '@content/chatgpt/api/conversation';

/**
 * ChatGPT DOM selectors
 *
 * Note: These selectors may change as ChatGPT updates their UI
 * Monitor for breakage and update as needed
 */
const CHATGPT_SELECTORS: ProviderSelectors = {
  messageContainer: '[data-message-author-role]',
  userMessage: '[data-message-author-role="user"]',
  assistantMessage: '[data-message-author-role="assistant"]',
  inputTextarea: '#prompt-textarea',
  sendButton: '[data-testid="send-button"]',
  conversationContainer: 'main',
  loadingIndicator: '.result-streaming',
};

/**
 * ChatGPTProvider class
 *
 * Implementation of AIProvider for ChatGPT platform
 */
export class ChatGPTProvider extends BaseProvider {
  readonly name: PlatformType = 'chatgpt';
  readonly version = '1.0.0';

  /**
   * Initialize ChatGPT provider
   *
   * Steps:
   * 1. Verify we're on ChatGPT
   * 2. Check authentication
   * 3. Wait for UI to load
   * 4. Setup observers
   */
  async initialize(): Promise<void> {
    this.log('Initializing ChatGPT provider...');

    try {
      // Verify hostname
      if (!window.location.hostname.includes('chat.openai.com') &&
          !window.location.hostname.includes('chatgpt.com')) {
        throw new Error('Not on ChatGPT domain');
      }

      // Check authentication (warn but don't fail)
      const authState = await this.getAuthState();
      if (!authState.isAuthenticated) {
        this.log('User may not be authenticated with ChatGPT', 'warn');
        // Don't throw - allow initialization to continue for testing
      }

      // Wait for main UI to load
      await this.waitForElement(CHATGPT_SELECTORS.conversationContainer, this.config.initTimeout);

      this.isInitialized = true;
      this.log('ChatGPT provider initialized successfully');
    } catch (error) {
      throw new ProviderError(
        ProviderErrorType.INITIALIZATION_FAILED,
        'Failed to initialize ChatGPT provider',
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Get authentication state
   *
   * ChatGPT shows different UI when logged out
   */
  async getAuthState(): Promise<AuthState> {
    // Check for login button (present when not authenticated)
    const loginButton = document.querySelector('[data-testid="login-button"]');

    // Check for user menu (present when authenticated)
    const userMenu = document.querySelector('[data-testid="profile-button"]');

    const isAuthenticated = !loginButton && !!userMenu;

    return {
      isAuthenticated,
      // Note: ChatGPT doesn't expose tokens in the DOM
      // We rely on existing session cookies
    };
  }

  /**
   * Get conversation metadata
   *
   * TODO: Extract conversation ID, model, title from ChatGPT UI
   */
  async getConversationMetadata(): Promise<ConversationMetadata | null> {
    this.assertInitialized();

    // Stub implementation
    // In future, parse URL for conversation ID and scrape UI for model info
    this.log('getConversationMetadata() - Stub implementation');

    return null;
  }

  /**
   * Get conversation history
   *
   * Extracts all messages from the current ChatGPT conversation
   */
  async getConversationHistory(limit?: number): Promise<Message[]> {
    this.assertInitialized();

    try {
      this.log(`Getting conversation history (limit=${limit})...`);

      // Query all message containers
      const messageElements = this.querySelectorAll(CHATGPT_SELECTORS.messageContainer);

      if (messageElements.length === 0) {
        this.log('No messages found in conversation', 'warn');
        return [];
      }

      this.log(`Found ${messageElements.length} message elements`);

      // Convert to Message[] format
      const messages: Message[] = [];

      for (let i = 0; i < messageElements.length; i++) {
        const element = messageElements[i];

        // Extract role from data attribute
        const role = element.getAttribute('data-message-author-role');

        if (!role || (role !== 'user' && role !== 'assistant')) {
          this.log(`Skipping message ${i}: invalid role "${role}"`, 'warn');
          continue;
        }

        // Extract content from markdown container
        const contentElement = element.querySelector('.markdown, [class*="markdown"]');

        if (!contentElement) {
          this.log(`Skipping message ${i}: no content element found`, 'warn');
          continue;
        }

        // Get text content (preserves line breaks)
        const content = this.extractTextContent(contentElement);

        if (!content || content.trim().length === 0) {
          this.log(`Skipping message ${i}: empty content`, 'warn');
          continue;
        }

        // Create message object
        const message: Message = {
          id: `chatgpt-msg-${i}`, // Generate stable ID based on position
          role: role as 'user' | 'assistant',
          content: content.trim(),
          timestamp: Date.now(), // We don't have real timestamps from DOM
          metadata: {
            // Could extract model info, but not critical for now
          },
        };

        messages.push(message);
      }

      this.log(`Extracted ${messages.length} messages from conversation`);

      // Apply limit if specified
      if (limit && limit > 0) {
        // Return last N messages (most recent)
        const limited = messages.slice(-limit);
        this.log(`Applied limit: ${messages.length} → ${limited.length} messages`);
        return limited;
      }

      return messages;

    } catch (error) {
      this.log('Failed to get conversation history', 'error');
      console.error('[ChatGPTProvider] Error getting conversation history:', error);
      return [];
    }
  }

  /**
   * Extract text content from element while preserving structure
   *
   * Handles code blocks, lists, and other formatted content
   */
  private extractTextContent(element: Element): string {
    // Clone element to avoid modifying DOM
    const clone = element.cloneNode(true) as Element;

    // Handle code blocks specially
    const codeBlocks = clone.querySelectorAll('pre code');
    codeBlocks.forEach((block) => {
      const code = block.textContent || '';
      // Replace with placeholder that will be preserved
      block.textContent = `\`\`\`\n${code}\n\`\`\``;
    });

    // Get all text content
    let text = clone.textContent || '';

    // Clean up extra whitespace while preserving structure
    text = text
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0)
      .join('\n');

    return text;
  }

  /**
   * Send message to ChatGPT via API (using fetch interception)
   *
   * Uses the conversationAPI to send messages and receive streaming responses
   */
  async sendMessage(options: SendMessageOptions): Promise<SendMessageResult> {
    this.assertInitialized();

    this.log(`Sending message via ChatGPT API: ${options.content.substring(0, 50)}...`);

    try {
      // Check if auth manager has a valid token
      if (!authManager.hasValidToken()) {
        // Wait for auth manager to be ready (token from interceptor)
        this.log('Waiting for auth token from interceptor...');
        await authManager.waitUntilReady();
      }

      // Track streaming progress
      let streamedContent = '';

      // Send message via API
      const response = await conversationAPI.sendMessage({
        message: options.content,
        // Note: We don't have conversationId in SendMessageOptions currently
        // This is fine for now - new conversations will be created
        parentMessageId: options.parentMessageId,
        onStream: (chunk) => {
          streamedContent = chunk;
          this.log(`Streaming... ${chunk.length} characters`);
          // Trigger progress callback if provided
          if (options.onProgress) {
            options.onProgress(chunk);
          }
        },
        onComplete: () => {
          this.log('Message completed successfully');
        },
        onError: (error) => {
          this.log('Message error', 'error');
          console.error('[ChatGPTProvider] Message error:', error);
        },
      });

      // Extract content
      const content = response.content.parts[0] || '';

      this.log('Message sent successfully');

      return {
        messageId: response.id,
        content,
        model: response.metadata?.model_slug,
      };

    } catch (error) {
      this.log('Failed to send message', 'error');

      throw new ProviderError(
        ProviderErrorType.SEND_MESSAGE_FAILED,
        `Failed to send message: ${error instanceof Error ? error.message : 'Unknown error'}`,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Get ChatGPT DOM selectors
   */
  getSelectors(): ProviderSelectors {
    return {
      ...CHATGPT_SELECTORS,
      ...this.config.customSelectors,
    };
  }
}

export default ChatGPTProvider;
