/**
 * ChatGPT Conversation API
 *
 * Handles sending messages and receiving streaming responses from ChatGPT's backend API.
 */

import { authManager } from './auth';
import type {
  ConversationRequest,
  ChatGPTMessage,
  StreamChunk,
  ChatGPTError,
} from './types';
import { logger } from '@utils/logger';

export interface SendMessageParams {
  message: string;
  conversationId?: string;
  parentMessageId?: string;
  onStream?: (chunk: string) => void;
  onComplete?: (response: ChatGPTMessage) => void;
  onError?: (error: Error) => void;
}

export class ChatGPTConversationAPI {
  // Use relative URL to avoid CORS issues between chat.openai.com and chatgpt.com
  // Updated endpoint as of 2025 - ChatGPT now uses /f/conversation
  private readonly CONVERSATION_ENDPOINT = '/backend-api/f/conversation';

  /**
   * Send a message to ChatGPT and handle streaming response
   */
  async sendMessage(params: SendMessageParams): Promise<ChatGPTMessage> {
    const {
      message,
      conversationId,
      parentMessageId = crypto.randomUUID(),
      onStream,
      onComplete,
      onError,
    } = params;

    try {
      // Get auth token
      const accessToken = authManager.getAccessToken();

      // Build message payload with new 2025 structure
      const userMessage: ChatGPTMessage = {
        id: crypto.randomUUID(),
        author: {
          role: 'user',
        },
        create_time: Date.now() / 1000, // Unix timestamp in seconds
        content: {
          content_type: 'text',
          parts: [message],
        },
        metadata: {
          selected_github_repos: [],
          selected_all_github_repos: false,
          serialization_metadata: {
            custom_symbol_offsets: [],
          },
        },
      };

      // Build request payload with new 2025 structure
      const payload: any = {
        action: 'next',
        messages: [userMessage],
        parent_message_id: conversationId ? parentMessageId : 'client-created-root',
        model: 'auto', // Let ChatGPT use user's selected model
        timezone_offset_min: new Date().getTimezoneOffset(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        conversation_mode: {
          kind: 'primary_assistant',
        },
        enable_message_followups: true,
        system_hints: [],
        supports_buffering: true,
        supported_encodings: ['v1'],
        client_contextual_info: {
          is_dark_mode: window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false,
          time_since_loaded: Math.floor(performance.now() / 1000),
          page_height: document.documentElement.scrollHeight,
          page_width: document.documentElement.scrollWidth,
          pixel_ratio: window.devicePixelRatio || 1,
          screen_height: window.screen.height,
          screen_width: window.screen.width,
        },
        paragen_cot_summary_display_override: 'allow',
        force_parallel_switch: 'auto',
      };

      // Add conversation ID if continuing existing conversation
      if (conversationId) {
        payload.conversation_id = conversationId;
      }

      logger.info('Sending message to ChatGPT', {
        messageLength: message.length,
        conversationId,
        hasParentMessage: !!parentMessageId,
      });

      // Get device-id from cookies
      const deviceId = this.getDeviceId();

      // Send request using relative URL (works on both chat.openai.com and chatgpt.com)
      const response = await fetch(this.CONVERSATION_ENDPOINT, {
        method: 'POST',
        headers: {
          'Accept': 'text/event-stream',
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${accessToken}`,
          'oai-device-id': deviceId,
          'oai-language': navigator.language || 'en-US',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        await this.handleErrorResponse(response);
      }

      // Parse streaming response
      const assistantMessage = await this.parseStreamingResponse(response, onStream);

      logger.info('Message sent successfully', {
        responseLength: assistantMessage.content.parts[0]?.length || 0,
        conversationId: conversationId,
      });

      if (onComplete) {
        onComplete(assistantMessage);
      }

      return assistantMessage;

    } catch (error) {
      logger.error('Failed to send message', error);

      if (onError) {
        onError(error as Error);
      }

      throw error;
    }
  }

  /**
   * Parse Server-Sent Events (SSE) streaming response
   */
  private async parseStreamingResponse(
    response: Response,
    onStream?: (chunk: string) => void
  ): Promise<ChatGPTMessage> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('No response body available');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let finalMessage: ChatGPTMessage | null = null;
    let conversationId: string | null = null;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        // Decode chunk
        buffer += decoder.decode(value, { stream: true });

        // Split by newlines
        const lines = buffer.split('\n');

        // Keep last incomplete line in buffer
        buffer = lines.pop() || '';

        // Process complete lines
        for (const line of lines) {
          if (!line.trim() || line.startsWith(':')) {
            continue; // Skip empty lines and comments
          }

          if (line.startsWith('data: ')) {
            const data = line.slice(6); // Remove "data: " prefix

            if (data === '[DONE]') {
              continue; // End of stream marker
            }

            try {
              const chunk: StreamChunk = JSON.parse(data);

              // Extract conversation ID
              if (chunk.conversation_id) {
                conversationId = chunk.conversation_id;
              }

              // Extract message
              if (chunk.message) {
                finalMessage = chunk.message;

                // Stream callback with current message text
                const text = chunk.message.content?.parts?.[0];
                if (onStream && text) {
                  onStream(text);
                }
              }

              // Check for errors
              if (chunk.error) {
                throw new Error(`ChatGPT API error: ${chunk.error}`);
              }

            } catch (parseError) {
              // Ignore JSON parse errors for malformed chunks
              logger.warn('Failed to parse SSE chunk', { data: data.substring(0, 100) });
            }
          }
        }
      }

    } finally {
      reader.releaseLock();
    }

    if (!finalMessage) {
      throw new Error('No response received from ChatGPT');
    }

    return finalMessage;
  }

  /**
   * Get device ID from cookies
   */
  private getDeviceId(): string {
    // Try to get from cookie
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'oai-did') {
        return value;
      }
    }

    // Fallback to generating one (less ideal but works)
    return crypto.randomUUID();
  }

  /**
   * Handle error responses from ChatGPT API
   */
  private async handleErrorResponse(response: Response): Promise<never> {
    let errorMessage = `ChatGPT API error: ${response.status} ${response.statusText}`;

    try {
      const errorData: ChatGPTError = await response.json();

      if (errorData.detail?.message) {
        errorMessage = errorData.detail.message;
      } else if (errorData.message) {
        errorMessage = errorData.message;
      }

      // Handle specific error codes
      if (response.status === 401) {
        throw new Error('Authentication failed. Please refresh the page to re-authenticate.');
      } else if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please wait a moment and try again.');
      } else if (response.status === 403) {
        throw new Error('Access forbidden. You may need ChatGPT Plus for this feature.');
      }

    } catch (parseError) {
      // If error response isn't JSON, use default message
    }

    throw new Error(errorMessage);
  }
}

// Singleton instance
export const conversationAPI = new ChatGPTConversationAPI();
