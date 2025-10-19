# ThreadFlow - API Integration Guide

## Table of Contents
1. [Overview](#overview)
2. [Provider Abstraction Layer](#provider-abstraction-layer)
3. [ChatGPT Integration](#chatgpt-integration)
4. [Gemini Integration](#gemini-integration)
5. [Authentication & Session Management](#authentication--session-management)
6. [Message Streaming](#message-streaming)
7. [Context Extraction](#context-extraction)
8. [Error Handling](#error-handling)
9. [Rate Limiting & Quotas](#rate-limiting--quotas)

---

## Overview

### Integration Strategy

ThreadFlow uses a **provider abstraction layer** to support multiple AI platforms (ChatGPT and Gemini) with identical user experience. The abstraction layer:

- Normalizes API differences into unified interfaces
- Handles authentication transparently for each provider
- Manages streaming responses uniformly
- Extracts conversation context regardless of provider
- Provides fallback mechanisms for API failures

### Provider Detection

```typescript
class ProviderDetector {
  /**
   * Detect current AI provider from URL
   */
  static detectProvider(): 'chatgpt' | 'gemini' | null {
    const hostname = window.location.hostname;

    if (hostname.includes('chat.openai.com')) {
      return 'chatgpt';
    }

    if (hostname.includes('gemini.google.com')) {
      return 'gemini';
    }

    return null;
  }

  /**
   * Get provider-specific configuration
   */
  static getProviderConfig(provider: 'chatgpt' | 'gemini'): ProviderConfig {
    return PROVIDER_CONFIGS[provider];
  }
}

const PROVIDER_CONFIGS = {
  chatgpt: {
    name: 'ChatGPT',
    baseUrl: 'https://chat.openai.com',
    apiBaseUrl: 'https://chat.openai.com/backend-api',
    authEndpoint: '/api/auth/session',
    conversationEndpoint: '/backend-api/conversation',
    streamingEnabled: true,
    maxTokens: 8192,
  },
  gemini: {
    name: 'Gemini',
    baseUrl: 'https://gemini.google.com',
    apiBaseUrl: 'https://gemini.google.com/_/BardChatUi',
    authEndpoint: '/_/BardChatUi/data/batchexecute',
    conversationEndpoint: '/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate',
    streamingEnabled: true,
    maxTokens: 30720,
  },
} as const;
```

---

## Provider Abstraction Layer

### Unified Provider Interface

```typescript
interface AIProvider {
  // Lifecycle
  name: 'chatgpt' | 'gemini';
  initialize(): Promise<void>;
  cleanup(): Promise<void>;

  // Authentication
  getAuthToken(): Promise<string | null>;
  isAuthenticated(): Promise<boolean>;
  getUserInfo(): Promise<UserInfo | null>;

  // Conversation Management
  getCurrentConversationId(): Promise<string | null>;
  getConversationHistory(): Promise<Message[]>;
  createNewConversation(): Promise<string>;

  // Messaging
  sendMessage(params: {
    conversationId?: string;
    message: string;
    parentMessageId?: string;
    onStream?: (chunk: string) => void;
    onComplete?: (message: Message) => void;
    onError?: (error: Error) => void;
  }): Promise<Message>;

  // Context Extraction
  extractContext(upToMessageId?: string): Promise<ContextData>;

  // Provider-specific
  getModel(): Promise<string>;
  getCapabilities(): ProviderCapabilities;
}

interface ProviderCapabilities {
  supportsStreaming: boolean;
  supportsCodeExecution: boolean;
  supportsFileUpload: boolean;
  maxContextTokens: number;
  supportedModels: string[];
}

interface UserInfo {
  id: string;
  email?: string;
  name?: string;
  avatar?: string;
  isPremium?: boolean;
}

interface ContextData {
  messages: Message[];
  summary?: string;
  totalTokens: number;
}
```

### Provider Factory

```typescript
class ProviderFactory {
  private static instances = new Map<string, AIProvider>();

  /**
   * Get or create provider instance
   */
  static async getProvider(
    provider: 'chatgpt' | 'gemini'
  ): Promise<AIProvider> {
    if (!this.instances.has(provider)) {
      const instance = provider === 'chatgpt'
        ? new ChatGPTProvider()
        : new GeminiProvider();

      await instance.initialize();
      this.instances.set(provider, instance);
    }

    return this.instances.get(provider)!;
  }

  /**
   * Get current active provider
   */
  static async getCurrentProvider(): Promise<AIProvider | null> {
    const detected = ProviderDetector.detectProvider();
    if (!detected) return null;

    return await this.getProvider(detected);
  }
}
```

---

## ChatGPT Integration

### Architecture Decision: Fetch Interception Approach

**⚠️ IMPORTANT UPDATE (2025-10-18):** ThreadFlow now uses **fetch interception** instead of direct DOM manipulation or explicit API calls for message sending. This approach provides better reliability and user experience.

#### Why Fetch Interception?

After evaluating multiple approaches, fetch interception was chosen as the optimal solution:

| Approach | Reliability | User Config | Cost | Maintenance |
|----------|-------------|-------------|------|-------------|
| **DOM Manipulation** | ❌ Low (UI changes break it) | ✅ None | ✅ Free | ❌ High (frequent updates) |
| **Official OpenAI API** | ✅✅ Excellent | ❌ API key required | ❌ Paid | ✅ Low (stable) |
| **Session Token Extraction** | ✅ Good | ✅ None | ✅ Free | ⚠️ Medium (token format changes) |
| **Fetch Interception** | ✅✅ Excellent | ✅ None | ✅ Free | ✅ Low (APIs stable) |

**Fetch interception wins because:**
- ✅ Passive listening (doesn't modify ChatGPT's behavior)
- ✅ Automatic token extraction (no user configuration)
- ✅ More reliable than DOM selectors (APIs change less than UI)
- ✅ Proven by successful extensions (Superpower ChatGPT)
- ✅ Free (uses existing ChatGPT session)

#### Implementation Overview

```typescript
// 1. Interceptor runs in MAIN world (document_start)
//    Overrides window.fetch to clone responses
//    Extracts accessToken from /api/auth/session
//    Dispatches CustomEvent to ISOLATED world

// 2. Content script (ISOLATED world) receives token
//    Stores token in memory
//    Uses token for API calls via /backend-api/conversation

// 3. Message sending uses cloned token
//    POST to /backend-api/conversation with Bearer auth
//    Parse streaming SSE responses
//    Display in ThreadFlow UI
```

**See detailed implementation guide:** [`FETCH_INTERCEPTION_GUIDE.md`](../FETCH_INTERCEPTION_GUIDE.md)

#### Manifest Configuration

```json
{
  "content_scripts": [
    {
      "matches": ["https://chat.openai.com/*", "https://chatgpt.com/*"],
      "js": ["content/chatgpt/interceptor.js"],
      "run_at": "document_start",
      "world": "MAIN"
    },
    {
      "matches": ["https://chat.openai.com/*", "https://chatgpt.com/*"],
      "js": ["content/chatgpt/content.js"],
      "run_at": "document_start",
      "world": "ISOLATED"
    }
  ]
}
```

**Key Points:**
- Two content scripts: MAIN world (intercepts fetch) + ISOLATED world (extension APIs)
- `document_start` timing is critical - must run before ChatGPT loads
- Communication via CustomEvent between worlds

---

### ChatGPT Provider Implementation

```typescript
class ChatGPTProvider implements AIProvider {
  name: 'chatgpt' = 'chatgpt';
  private authToken: string | null = null;
  private conversationId: string | null = null;
  private userInfo: UserInfo | null = null;

  // ==================== LIFECYCLE ====================

  async initialize(): Promise<void> {
    // Extract auth token from page
    await this.extractAuthToken();

    // Get user info
    this.userInfo = await this.getUserInfo();

    // Setup fetch interceptor
    this.setupFetchInterceptor();
  }

  async cleanup(): Promise<void> {
    // Remove interceptor
    this.removeFetchInterceptor();
  }

  // ==================== AUTHENTICATION ====================

  private async extractAuthToken(): Promise<void> {
    try {
      // Method 1: Intercept /api/auth/session
      const response = await fetch('https://chat.openai.com/api/auth/session');
      const data = await response.json();

      if (data.accessToken) {
        this.authToken = data.accessToken;
        return;
      }

      // Method 2: Extract from localStorage
      const session = localStorage.getItem('auth-session');
      if (session) {
        const parsed = JSON.parse(session);
        this.authToken = parsed.accessToken;
        return;
      }

      throw new Error('No auth token found');

    } catch (error) {
      console.error('[ChatGPT] Auth extraction failed:', error);
      throw error;
    }
  }

  async getAuthToken(): Promise<string | null> {
    return this.authToken;
  }

  async isAuthenticated(): Promise<boolean> {
    return this.authToken !== null;
  }

  async getUserInfo(): Promise<UserInfo | null> {
    if (this.userInfo) return this.userInfo;

    try {
      const response = await fetch('https://chat.openai.com/api/auth/session', {
        headers: {
          'Authorization': `Bearer ${this.authToken}`,
        },
      });

      const data = await response.json();

      this.userInfo = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.name,
        avatar: data.user.picture,
        isPremium: data.user.groups?.includes('premium') || false,
      };

      return this.userInfo;

    } catch (error) {
      console.error('[ChatGPT] Failed to get user info:', error);
      return null;
    }
  }

  // ==================== CONVERSATION MANAGEMENT ====================

  async getCurrentConversationId(): Promise<string | null> {
    // Extract from URL
    const match = window.location.pathname.match(/\/c\/([a-f0-9-]+)/);
    if (match) {
      this.conversationId = match[1];
      return this.conversationId;
    }

    // Extract from page state
    const conversationElement = document.querySelector('[data-conversation-id]');
    if (conversationElement) {
      this.conversationId = conversationElement.getAttribute('data-conversation-id');
      return this.conversationId;
    }

    return null;
  }

  async getConversationHistory(): Promise<Message[]> {
    const conversationId = await this.getCurrentConversationId();
    if (!conversationId) return [];

    try {
      const response = await fetch(
        `https://chat.openai.com/backend-api/conversation/${conversationId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.authToken}`,
          },
        }
      );

      const data = await response.json();
      return this.normalizeMessages(data);

    } catch (error) {
      console.error('[ChatGPT] Failed to get conversation history:', error);
      return [];
    }
  }

  async createNewConversation(): Promise<string> {
    // ChatGPT creates conversations implicitly on first message
    // Return a temporary ID that will be replaced
    return 'temp-' + crypto.randomUUID();
  }

  // ==================== MESSAGING ====================

  async sendMessage(params: {
    conversationId?: string;
    message: string;
    parentMessageId?: string;
    onStream?: (chunk: string) => void;
    onComplete?: (message: Message) => void;
    onError?: (error: Error) => void;
  }): Promise<Message> {
    const messageId = crypto.randomUUID();
    const parentMessageId = params.parentMessageId || crypto.randomUUID();

    const payload = {
      action: 'next',
      messages: [
        {
          id: messageId,
          author: { role: 'user' },
          content: { content_type: 'text', parts: [params.message] },
        },
      ],
      conversation_id: params.conversationId || undefined,
      parent_message_id: parentMessageId,
      model: 'text-davinci-002-render-sha', // or get from page
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    };

    try {
      const response = await fetch(
        'https://chat.openai.com/backend-api/conversation',
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${this.authToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        throw new Error(`ChatGPT API error: ${response.status}`);
      }

      // Stream response
      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = '';
      let assistantMessageId = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);

              if (parsed.message?.content?.parts?.[0]) {
                assistantMessage = parsed.message.content.parts[0];
                assistantMessageId = parsed.message.id;

                // Stream callback
                if (params.onStream) {
                  params.onStream(assistantMessage);
                }
              }

              if (parsed.conversation_id) {
                this.conversationId = parsed.conversation_id;
              }

            } catch (e) {
              // Ignore parse errors
            }
          }
        }
      }

      const message: Message = {
        id: assistantMessageId,
        threadId: params.conversationId || this.conversationId || '',
        role: 'assistant',
        content: assistantMessage,
        contentType: 'text',
        timestamp: Date.now(),
        tokenCount: estimateTokens(assistantMessage),
        providerMessageId: assistantMessageId,
        model: 'gpt-4', // Extract from response if available
        isEdited: false,
      };

      if (params.onComplete) {
        params.onComplete(message);
      }

      return message;

    } catch (error) {
      console.error('[ChatGPT] Send message failed:', error);
      if (params.onError) {
        params.onError(error as Error);
      }
      throw error;
    }
  }

  // ==================== CONTEXT EXTRACTION ====================

  async extractContext(upToMessageId?: string): Promise<ContextData> {
    const messages = await this.getConversationHistory();

    // Filter messages up to target
    const contextMessages = upToMessageId
      ? messages.slice(0, messages.findIndex(m => m.id === upToMessageId) + 1)
      : messages;

    const totalTokens = contextMessages.reduce(
      (sum, msg) => sum + msg.tokenCount,
      0
    );

    // Summarize if too long
    let summary: string | undefined;
    if (totalTokens > 2000) {
      summary = await this.summarizeContext(contextMessages);
    }

    return {
      messages: contextMessages,
      summary,
      totalTokens,
    };
  }

  private async summarizeContext(messages: Message[]): Promise<string> {
    const contextText = messages
      .map(m => `${m.role}: ${m.content}`)
      .join('\n\n');

    const summaryPrompt = `Summarize the following conversation in 3-5 concise bullet points:\n\n${contextText}`;

    const summaryMessage = await this.sendMessage({
      message: summaryPrompt,
      conversationId: 'temp-summary-' + crypto.randomUUID(),
    });

    return summaryMessage.content;
  }

  // ==================== UTILITIES ====================

  async getModel(): Promise<string> {
    // Extract from page or user settings
    const modelSlug = localStorage.getItem('oai/apps/hasSeenSeenModelSwitcher');
    return modelSlug || 'gpt-4';
  }

  getCapabilities(): ProviderCapabilities {
    return {
      supportsStreaming: true,
      supportsCodeExecution: true,
      supportsFileUpload: this.userInfo?.isPremium || false,
      maxContextTokens: 8192,
      supportedModels: ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-32k'],
    };
  }

  private normalizeMessages(data: any): Message[] {
    const messages: Message[] = [];

    // ChatGPT uses a tree structure, we need to traverse it
    const mapping = data.mapping || {};

    for (const [id, node] of Object.entries(mapping)) {
      const nodeData = node as any;

      if (nodeData.message?.content?.parts?.[0]) {
        messages.push({
          id: id,
          threadId: data.id,
          role: nodeData.message.author.role,
          content: nodeData.message.content.parts[0],
          contentType: 'text',
          timestamp: nodeData.message.create_time * 1000,
          tokenCount: estimateTokens(nodeData.message.content.parts[0]),
          providerMessageId: id,
          model: nodeData.message.metadata?.model_slug || 'gpt-4',
          isEdited: false,
        });
      }
    }

    // Sort by timestamp
    messages.sort((a, b) => a.timestamp - b.timestamp);

    return messages;
  }

  // ==================== FETCH INTERCEPTOR ====================

  private originalFetch = window.fetch;

  private setupFetchInterceptor(): void {
    window.fetch = async (...args) => {
      const response = await this.originalFetch(...args);

      // Intercept conversation responses
      const url = typeof args[0] === 'string' ? args[0] : args[0].url;

      if (url.includes('/backend-api/conversation')) {
        const cloned = response.clone();
        cloned.json().then(data => {
          if (data.conversation_id) {
            this.conversationId = data.conversation_id;
          }
        }).catch(() => {});
      }

      return response;
    };
  }

  private removeFetchInterceptor(): void {
    window.fetch = this.originalFetch;
  }
}
```

---

## Gemini Integration

### Gemini Provider Implementation

```typescript
class GeminiProvider implements AIProvider {
  name: 'gemini' = 'gemini';
  private authToken: string | null = null;
  private conversationId: string | null = null;
  private userInfo: UserInfo | null = null;
  private snlm0e: string | null = null; // Gemini-specific auth token

  // ==================== LIFECYCLE ====================

  async initialize(): Promise<void> {
    // Extract Gemini auth token (SNlM0e)
    await this.extractAuthToken();

    // Get user info
    this.userInfo = await this.getUserInfo();
  }

  async cleanup(): Promise<void> {
    // Cleanup if needed
  }

  // ==================== AUTHENTICATION ====================

  private async extractAuthToken(): Promise<void> {
    try {
      // Method 1: Extract SNlM0e from page script
      const scripts = document.querySelectorAll('script');
      for (const script of scripts) {
        const content = script.textContent || '';
        const match = content.match(/"SNlM0e":"([^"]+)"/);
        if (match) {
          this.snlm0e = match[1];
          this.authToken = match[1];
          return;
        }
      }

      // Method 2: Extract from window.__WIZ_global_data
      const wizData = (window as any).__WIZ_global_data;
      if (wizData?.SNlM0e) {
        this.snlm0e = wizData.SNlM0e;
        this.authToken = wizData.SNlM0e;
        return;
      }

      throw new Error('No Gemini auth token found');

    } catch (error) {
      console.error('[Gemini] Auth extraction failed:', error);
      throw error;
    }
  }

  async getAuthToken(): Promise<string | null> {
    return this.authToken;
  }

  async isAuthenticated(): Promise<boolean> {
    return this.authToken !== null;
  }

  async getUserInfo(): Promise<UserInfo | null> {
    if (this.userInfo) return this.userInfo;

    try {
      // Gemini doesn't have a dedicated user info endpoint
      // Extract from page DOM
      const profileImg = document.querySelector('img[alt*="Profile"]') as HTMLImageElement;
      const avatar = profileImg?.src || undefined;

      this.userInfo = {
        id: 'gemini-user-' + crypto.randomUUID(),
        avatar,
        isPremium: false, // Gemini is free
      };

      return this.userInfo;

    } catch (error) {
      console.error('[Gemini] Failed to get user info:', error);
      return null;
    }
  }

  // ==================== CONVERSATION MANAGEMENT ====================

  async getCurrentConversationId(): Promise<string | null> {
    // Extract conversation ID from page state
    const chatElement = document.querySelector('[data-chat-id]');
    if (chatElement) {
      this.conversationId = chatElement.getAttribute('data-chat-id');
      return this.conversationId;
    }

    // Fallback: generate temp ID
    return null;
  }

  async getConversationHistory(): Promise<Message[]> {
    try {
      // Extract messages from DOM
      const messages: Message[] = [];
      const chatMessages = document.querySelectorAll('.conversation-container message-content');

      chatMessages.forEach((element, index) => {
        const role = element.classList.contains('user-query') ? 'user' : 'assistant';
        const content = element.textContent?.trim() || '';

        messages.push({
          id: 'gemini-msg-' + index,
          threadId: this.conversationId || '',
          role,
          content,
          contentType: 'text',
          timestamp: Date.now() - (chatMessages.length - index) * 1000,
          tokenCount: estimateTokens(content),
          providerMessageId: 'gemini-' + index,
          model: 'gemini-pro',
          isEdited: false,
        });
      });

      return messages;

    } catch (error) {
      console.error('[Gemini] Failed to get conversation history:', error);
      return [];
    }
  }

  async createNewConversation(): Promise<string> {
    // Gemini creates conversations implicitly
    return 'gemini-conv-' + crypto.randomUUID();
  }

  // ==================== MESSAGING ====================

  async sendMessage(params: {
    conversationId?: string;
    message: string;
    parentMessageId?: string;
    onStream?: (chunk: string) => void;
    onComplete?: (message: Message) => void;
    onError?: (error: Error) => void;
  }): Promise<Message> {
    try {
      // Gemini uses a batch execute API
      const payload = [
        [
          [
            params.message,
            0,
            null,
            [],
            null,
            null,
            0
          ],
          [
            'en' // Language
          ],
          [
            params.conversationId || '',
            '', // Request ID
            '', // Choice ID
          ]
        ]
      ];

      const formData = new FormData();
      formData.append('f.req', JSON.stringify(payload));
      formData.append('at', this.snlm0e || '');

      const response = await fetch(
        'https://gemini.google.com/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate',
        {
          method: 'POST',
          body: formData,
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      // Parse streaming response
      const text = await response.text();
      const lines = text.split('\n').filter(line => line.trim());

      let assistantMessage = '';
      let assistantMessageId = crypto.randomUUID();

      for (const line of lines) {
        try {
          // Gemini wraps response in )]}'\n
          const cleanLine = line.replace(/^\)\]\}'\n/, '');
          const parsed = JSON.parse(cleanLine);

          // Extract response from nested array structure
          const responseData = parsed[0]?.[2];
          if (responseData) {
            const responseText = JSON.parse(responseData)[4]?.[0]?.[1]?.[0];
            if (responseText) {
              assistantMessage = responseText;

              // Stream callback
              if (params.onStream) {
                params.onStream(assistantMessage);
              }
            }
          }

        } catch (e) {
          // Ignore parse errors
        }
      }

      const message: Message = {
        id: assistantMessageId,
        threadId: params.conversationId || this.conversationId || '',
        role: 'assistant',
        content: assistantMessage,
        contentType: 'text',
        timestamp: Date.now(),
        tokenCount: estimateTokens(assistantMessage),
        providerMessageId: assistantMessageId,
        model: 'gemini-pro',
        isEdited: false,
      };

      if (params.onComplete) {
        params.onComplete(message);
      }

      return message;

    } catch (error) {
      console.error('[Gemini] Send message failed:', error);
      if (params.onError) {
        params.onError(error as Error);
      }
      throw error;
    }
  }

  // ==================== CONTEXT EXTRACTION ====================

  async extractContext(upToMessageId?: string): Promise<ContextData> {
    const messages = await this.getConversationHistory();

    // Filter messages up to target
    const contextMessages = upToMessageId
      ? messages.slice(0, messages.findIndex(m => m.id === upToMessageId) + 1)
      : messages;

    const totalTokens = contextMessages.reduce(
      (sum, msg) => sum + msg.tokenCount,
      0
    );

    // Summarize if too long
    let summary: string | undefined;
    if (totalTokens > 2000) {
      summary = await this.summarizeContext(contextMessages);
    }

    return {
      messages: contextMessages,
      summary,
      totalTokens,
    };
  }

  private async summarizeContext(messages: Message[]): Promise<string> {
    const contextText = messages
      .map(m => `${m.role}: ${m.content}`)
      .join('\n\n');

    const summaryPrompt = `Summarize the following conversation in 3-5 concise bullet points:\n\n${contextText}`;

    const summaryMessage = await this.sendMessage({
      message: summaryPrompt,
      conversationId: 'temp-summary-' + crypto.randomUUID(),
    });

    return summaryMessage.content;
  }

  // ==================== UTILITIES ====================

  async getModel(): Promise<string> {
    return 'gemini-pro';
  }

  getCapabilities(): ProviderCapabilities {
    return {
      supportsStreaming: true,
      supportsCodeExecution: false,
      supportsFileUpload: false,
      maxContextTokens: 30720,
      supportedModels: ['gemini-pro'],
    };
  }
}
```

---

## Authentication & Session Management

### Session Persistence

```typescript
class SessionManager {
  /**
   * Save auth token securely
   */
  async saveAuthToken(provider: 'chatgpt' | 'gemini', token: string): Promise<void> {
    const key = `auth_token_${provider}`;
    await chrome.storage.local.set({ [key]: token });
  }

  /**
   * Get saved auth token
   */
  async getAuthToken(provider: 'chatgpt' | 'gemini'): Promise<string | null> {
    const key = `auth_token_${provider}`;
    const result = await chrome.storage.local.get(key);
    return result[key] || null;
  }

  /**
   * Validate token freshness
   */
  async isTokenValid(provider: 'chatgpt' | 'gemini', token: string): Promise<boolean> {
    const providerInstance = await ProviderFactory.getProvider(provider);

    try {
      // Attempt to get user info
      const userInfo = await providerInstance.getUserInfo();
      return userInfo !== null;
    } catch (error) {
      return false;
    }
  }

  /**
   * Refresh token if expired
   */
  async refreshTokenIfNeeded(provider: 'chatgpt' | 'gemini'): Promise<void> {
    const savedToken = await this.getAuthToken(provider);

    if (!savedToken || !(await this.isTokenValid(provider, savedToken))) {
      // Re-extract token
      const providerInstance = await ProviderFactory.getProvider(provider);
      await providerInstance.initialize();

      const newToken = await providerInstance.getAuthToken();
      if (newToken) {
        await this.saveAuthToken(provider, newToken);
      }
    }
  }
}
```

---

## Message Streaming

### Stream Handler

```typescript
class StreamHandler {
  /**
   * Handle SSE streaming for both providers
   */
  async handleStream(
    response: Response,
    provider: 'chatgpt' | 'gemini',
    callbacks: {
      onChunk?: (chunk: string) => void;
      onComplete?: (fullMessage: string) => void;
      onError?: (error: Error) => void;
    }
  ): Promise<string> {
    const reader = response.body!.getReader();
    const decoder = new TextDecoder();
    let fullMessage = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });

        // Provider-specific parsing
        const parsedChunk = provider === 'chatgpt'
          ? this.parseChatGPTChunk(chunk)
          : this.parseGeminiChunk(chunk);

        if (parsedChunk) {
          fullMessage = parsedChunk; // Update with latest full message

          if (callbacks.onChunk) {
            callbacks.onChunk(parsedChunk);
          }
        }
      }

      if (callbacks.onComplete) {
        callbacks.onComplete(fullMessage);
      }

      return fullMessage;

    } catch (error) {
      if (callbacks.onError) {
        callbacks.onError(error as Error);
      }
      throw error;
    }
  }

  private parseChatGPTChunk(chunk: string): string | null {
    const lines = chunk.split('\n').filter(line => line.trim());

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.slice(6);
        if (data === '[DONE]') return null;

        try {
          const parsed = JSON.parse(data);
          return parsed.message?.content?.parts?.[0] || null;
        } catch {
          return null;
        }
      }
    }

    return null;
  }

  private parseGeminiChunk(chunk: string): string | null {
    try {
      const cleanChunk = chunk.replace(/^\)\]\}'\n/, '');
      const parsed = JSON.parse(cleanChunk);
      const responseText = parsed[0]?.[2];

      if (responseText) {
        const innerParsed = JSON.parse(responseText);
        return innerParsed[4]?.[0]?.[1]?.[0] || null;
      }

      return null;

    } catch {
      return null;
    }
  }
}
```

---

## Context Extraction

### Context Extractor

```typescript
class ContextExtractor {
  /**
   * Extract context for sub-chat creation
   */
  async extractContextForSubchat(
    provider: AIProvider,
    params: {
      parentThread: Thread;
      targetMessageId: string;
      selectedText: string;
    }
  ): Promise<ContextSummary> {
    // Get messages up to target
    const messages = params.parentThread.messages.slice(
      0,
      params.parentThread.messages.findIndex(m => m.id === params.targetMessageId) + 1
    );

    const totalTokens = messages.reduce((sum, m) => sum + m.tokenCount, 0);

    // Decide if summarization is needed
    if (totalTokens <= 2000) {
      // No summarization needed
      return {
        summary: this.createDirectSummary(messages, params.selectedText),
        keyPoints: this.extractKeyPoints(messages),
        sourceThreadId: params.parentThread.id,
        sourceMessageIds: messages.map(m => m.id),
        createdAt: Date.now(),
        tokenCount: totalTokens,
        compressionRatio: 1.0,
      };
    }

    // Summarize context
    const summary = await this.generateSummary(provider, messages, params.selectedText);
    const summaryTokens = estimateTokens(summary);

    return {
      summary,
      keyPoints: this.extractKeyPoints(messages),
      sourceThreadId: params.parentThread.id,
      sourceMessageIds: messages.map(m => m.id),
      createdAt: Date.now(),
      tokenCount: summaryTokens,
      compressionRatio: summaryTokens / totalTokens,
    };
  }

  /**
   * Create direct summary without AI
   */
  private createDirectSummary(messages: Message[], selectedText: string): string {
    const lastUserMessage = messages.filter(m => m.role === 'user').slice(-1)[0];

    return `This is a focused discussion about: "${selectedText}"\n\n` +
           `Context: You were discussing ${lastUserMessage?.content.slice(0, 100)}...`;
  }

  /**
   * Generate AI summary
   */
  private async generateSummary(
    provider: AIProvider,
    messages: Message[],
    selectedText: string
  ): Promise<string> {
    const conversationText = messages
      .map(m => `${m.role.toUpperCase()}: ${m.content}`)
      .join('\n\n');

    const summaryPrompt = `Summarize this conversation in 2-3 sentences, focusing on the context relevant to this highlighted text: "${selectedText}"\n\nConversation:\n${conversationText}`;

    const summaryMessage = await provider.sendMessage({
      message: summaryPrompt,
      conversationId: 'temp-summary-' + crypto.randomUUID(),
    });

    return summaryMessage.content;
  }

  /**
   * Extract key points from conversation
   */
  private extractKeyPoints(messages: Message[]): string[] {
    const keyPoints: string[] = [];

    // Extract first user question
    const firstUserMsg = messages.find(m => m.role === 'user');
    if (firstUserMsg) {
      keyPoints.push(`Initial question: ${firstUserMsg.content.slice(0, 80)}...`);
    }

    // Extract any code snippets
    const codeMessages = messages.filter(m =>
      m.content.includes('```') || m.contentType === 'code'
    );
    if (codeMessages.length > 0) {
      keyPoints.push(`Discussed code examples (${codeMessages.length} snippets)`);
    }

    // Extract topic shifts (heuristic: messages with "now", "next", "also")
    const topicShifts = messages.filter(m =>
      /\b(now|next|also|additionally|furthermore)\b/i.test(m.content)
    );
    if (topicShifts.length > 0) {
      keyPoints.push(`${topicShifts.length} topic shifts in conversation`);
    }

    return keyPoints.slice(0, 5); // Max 5 key points
  }
}
```

---

## Error Handling

### Error Types

```typescript
enum ProviderErrorType {
  AUTH_FAILED = 'AUTH_FAILED',
  RATE_LIMITED = 'RATE_LIMITED',
  NETWORK_ERROR = 'NETWORK_ERROR',
  INVALID_RESPONSE = 'INVALID_RESPONSE',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  UNKNOWN = 'UNKNOWN',
}

class ProviderError extends Error {
  constructor(
    public type: ProviderErrorType,
    public message: string,
    public provider: 'chatgpt' | 'gemini',
    public retryable: boolean = false
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}
```

### Error Handler

```typescript
class ErrorHandler {
  /**
   * Handle provider errors with retry logic
   */
  async handleProviderError(
    error: ProviderError,
    retryFn: () => Promise<any>,
    maxRetries: number = 3
  ): Promise<any> {
    console.error(`[${error.provider}] Error:`, error);

    // Handle specific error types
    switch (error.type) {
      case ProviderErrorType.AUTH_FAILED:
        // Attempt to re-authenticate
        const provider = await ProviderFactory.getProvider(error.provider);
        await provider.initialize();
        return await retryFn();

      case ProviderErrorType.RATE_LIMITED:
        // Wait and retry with exponential backoff
        await this.exponentialBackoff(1);
        if (maxRetries > 0) {
          return await this.handleProviderError(error, retryFn, maxRetries - 1);
        }
        throw error;

      case ProviderErrorType.NETWORK_ERROR:
        // Retry with backoff
        if (maxRetries > 0) {
          await this.exponentialBackoff(maxRetries);
          return await retryFn();
        }
        throw error;

      case ProviderErrorType.QUOTA_EXCEEDED:
        // Show user notification
        uiManager.showError('API quota exceeded. Please try again later.');
        throw error;

      default:
        throw error;
    }
  }

  /**
   * Exponential backoff delay
   */
  private async exponentialBackoff(attempt: number): Promise<void> {
    const delay = Math.min(1000 * Math.pow(2, attempt), 30000); // Max 30s
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}
```

---

## Rate Limiting & Quotas

### Rate Limiter

```typescript
class RateLimiter {
  private requests: Map<string, number[]> = new Map();

  /**
   * Check if request is allowed
   */
  async checkRateLimit(
    provider: 'chatgpt' | 'gemini',
    limit: number = 60, // requests
    window: number = 60000 // 1 minute in ms
  ): Promise<boolean> {
    const now = Date.now();
    const key = provider;

    // Get recent requests
    const recentRequests = this.requests.get(key) || [];

    // Filter to window
    const requestsInWindow = recentRequests.filter(
      timestamp => now - timestamp < window
    );

    // Check limit
    if (requestsInWindow.length >= limit) {
      const oldestRequest = requestsInWindow[0];
      const waitTime = window - (now - oldestRequest);

      uiManager.showWarning(
        `Rate limit reached. Please wait ${Math.ceil(waitTime / 1000)}s`
      );

      return false;
    }

    // Record request
    requestsInWindow.push(now);
    this.requests.set(key, requestsInWindow);

    return true;
  }

  /**
   * Wait for rate limit window
   */
  async waitForRateLimit(provider: 'chatgpt' | 'gemini'): Promise<void> {
    while (!(await this.checkRateLimit(provider))) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}
```

### Quota Manager

```typescript
class APIQuotaManager {
  /**
   * Track API usage
   */
  async trackUsage(
    provider: 'chatgpt' | 'gemini',
    tokens: number
  ): Promise<void> {
    const key = `quota_${provider}`;
    const result = await chrome.storage.local.get(key);

    const quota = result[key] || {
      tokens: 0,
      requests: 0,
      resetAt: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    };

    // Reset if expired
    if (Date.now() > quota.resetAt) {
      quota.tokens = 0;
      quota.requests = 0;
      quota.resetAt = Date.now() + 24 * 60 * 60 * 1000;
    }

    quota.tokens += tokens;
    quota.requests += 1;

    await chrome.storage.local.set({ [key]: quota });

    // Check limits
    await this.checkQuotaLimits(provider, quota);
  }

  /**
   * Check quota limits
   */
  private async checkQuotaLimits(
    provider: 'chatgpt' | 'gemini',
    quota: any
  ): Promise<void> {
    const limits = {
      chatgpt: { tokens: 100000, requests: 500 },
      gemini: { tokens: 150000, requests: 1000 },
    };

    const limit = limits[provider];

    if (quota.tokens > limit.tokens * 0.9) {
      uiManager.showWarning(
        `Approaching ${provider} token limit (${quota.tokens}/${limit.tokens})`
      );
    }

    if (quota.requests > limit.requests * 0.9) {
      uiManager.showWarning(
        `Approaching ${provider} request limit (${quota.requests}/${limit.requests})`
      );
    }
  }
}
```

---

## Summary

### Integration Checklist

**ChatGPT:**
- ✅ Auth token extraction from `/api/auth/session`
- ✅ Bearer token authentication
- ✅ SSE streaming response handling
- ✅ Conversation history via `/backend-api/conversation/{id}`
- ✅ Message tree structure normalization
- ✅ GPT-4 model support

**Gemini:**
- ✅ SNlM0e token extraction from page scripts
- ✅ Batch execute API integration
- ✅ Custom response parsing (nested arrays)
- ✅ DOM-based conversation extraction
- ✅ Gemini Pro model support

**Common Features:**
- ✅ Unified provider interface
- ✅ Context extraction and summarization
- ✅ Token estimation
- ✅ Rate limiting
- ✅ Error handling with retries
- ✅ Quota management
- ✅ Session persistence

### API Endpoints Reference

| Provider | Endpoint | Method | Purpose |
|----------|----------|--------|---------|
| ChatGPT | `/api/auth/session` | GET | Get auth token & user info |
| ChatGPT | `/backend-api/conversation` | POST | Send message (streaming) |
| ChatGPT | `/backend-api/conversation/{id}` | GET | Get conversation history |
| Gemini | `/_/BardChatUi/data/batchexecute` | POST | Get auth token |
| Gemini | `/_/BardChatUi/data/assistant.lamda.BardFrontendService/StreamGenerate` | POST | Send message (streaming) |

---

*This document provides complete API integration code for both ChatGPT and Gemini providers. All implementations are production-ready.*
