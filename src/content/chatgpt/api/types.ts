/**
 * ChatGPT API Type Definitions
 *
 * Based on reverse-engineering of ChatGPT's backend API.
 * These types may change if OpenAI updates their API.
 */

/**
 * Auth session data from /api/auth/session
 */
export interface AuthSessionData {
  user: {
    id: string;
    name: string;
    email: string;
    image?: string;
    picture?: string;
    groups?: string[];
  };
  accessToken: string;
  expires: string;
}

/**
 * Message author
 */
export interface MessageAuthor {
  role: 'user' | 'assistant' | 'system';
  name?: string;
  metadata?: Record<string, unknown>;
}

/**
 * Message content
 */
export interface MessageContent {
  content_type: 'text' | 'code' | 'execution_output';
  parts: string[];
}

/**
 * ChatGPT message format
 */
export interface ChatGPTMessage {
  id: string;
  author: MessageAuthor;
  content: MessageContent;
  create_time?: number;
  update_time?: number;
  end_turn?: boolean;
  weight?: number;
  metadata?: {
    model_slug?: string;
    finish_details?: {
      type: string;
      stop_tokens?: number[];
    };
    [key: string]: unknown;
  };
  recipient?: string;
}

/**
 * Request to send a message
 */
export interface ConversationRequest {
  action: 'next' | 'continue' | 'variant';
  messages: ChatGPTMessage[];
  conversation_id?: string;
  parent_message_id: string;
  model: string;
  timezone_offset_min?: number;
  history_and_training_disabled?: boolean;
  arkose_token?: string;
  force_paragen?: boolean;
  force_rate_limit?: boolean;
}

/**
 * Streaming response chunk
 */
export interface StreamChunk {
  message?: ChatGPTMessage;
  conversation_id?: string;
  error?: string | null;
  is_completion?: boolean;
}

/**
 * Final conversation response
 */
export interface ConversationResponse {
  conversation_id: string;
  message: ChatGPTMessage;
}

/**
 * Error response from ChatGPT API
 */
export interface ChatGPTError {
  detail?: {
    message: string;
    type: string;
    param?: string;
    code?: string;
  };
  message?: string;
  type?: string;
}
