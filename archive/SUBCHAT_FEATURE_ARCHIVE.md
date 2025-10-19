# SubChat Feature - Archive

**Status:** Deprioritized
**Reason:** ChatGPT API complexity (sentinel tokens, heavy anti-bot protection)
**Archived Date:** October 19, 2025

---

## Overview

The SubChat feature was initially designed to enable multi-threaded conversations within ChatGPT. Users could highlight text in AI responses to create focused sub-conversations while maintaining full context.

## Why Deprioritized

### Technical Challenges

1. **API Complexity**
   - ChatGPT's `/backend-api/f/conversation` endpoint requires multiple sentinel tokens
   - These tokens are anti-bot protection generated dynamically on the client side
   - Includes: `openai-sentinel-chat-requirements-token`, `openai-sentinel-proof-token`, `openai-sentinel-turnstile-token`
   - Reverse engineering these is non-trivial and likely to break with updates

2. **CORS Issues**
   - Cross-origin requests between `chat.openai.com` and `chatgpt.com`
   - Content script (ISOLATED world) vs page context (MAIN world) complications

3. **Maintenance Burden**
   - ChatGPT API changes frequently
   - High risk of breaking with each update
   - Would require constant monitoring and updates

### What Was Built

#### Completed Components

1. **Thread Management System**
   - `src/core/ThreadController.ts` - Thread creation, hierarchy, operations
   - `src/storage/StorageManager.ts` - Persistence with chrome.storage.local
   - `src/types/index.ts` - Complete data models

2. **UI Components**
   - `src/ui/SidebarPanel.ts` - Thread list sidebar (~600 LOC)
   - `src/ui/ThreadView.ts` - Message interface (~400 LOC)
   - `src/ui/HighlightManager.ts` - Text selection handling

3. **Authentication System**
   - `src/content/chatgpt/api/auth.ts` - Auth token management
   - `public/interceptor.js` - Fetch interception in MAIN world
   - `src/content/chatgpt/load-interceptor.ts` - Early event listeners

4. **API Integration (Partially Working)**
   - `src/content/chatgpt/api/conversation.ts` - Conversation API client
   - Updated for 2025 API format (`/backend-api/f/conversation`)
   - Missing: Sentinel token generation

5. **Provider Abstraction**
   - `src/providers/ChatGPTProvider.ts` - ChatGPT implementation
   - `src/providers/BaseProvider.ts` - Base provider class
   - `src/providers/ProviderFactory.ts` - Factory pattern

#### Files Created
```
src/
├── core/
│   └── ThreadController.ts
├── storage/
│   └── StorageManager.ts
├── ui/
│   ├── SidebarPanel.ts
│   ├── ThreadView.ts
│   └── HighlightManager.ts
├── content/
│   ├── ContentScript.ts
│   ├── HighlightManager.ts
│   └── chatgpt/
│       ├── content.ts
│       ├── load-interceptor.ts
│       ├── auth-listener.ts (deprecated)
│       └── api/
│           ├── auth.ts
│           ├── conversation.ts
│           └── types.ts
├── providers/
│   ├── BaseProvider.ts
│   ├── ChatGPTProvider.ts
│   ├── GeminiProvider.ts
│   └── ProviderFactory.ts
└── types/
    └── index.ts

public/
└── interceptor.js
```

## What Worked

✅ **Thread data model** - Clean, hierarchical structure
✅ **Local storage** - Reliable persistence with chrome.storage.local
✅ **UI components** - Sidebar, thread view, highlighting all functional
✅ **Auth token extraction** - Successfully captures Bearer tokens
✅ **Conversation history extraction** - Can read from DOM and API
✅ **Delete threads** - Full deletion with hierarchy cleanup

## What Didn't Work

❌ **Sending messages via API** - Blocked by sentinel tokens
❌ **Creating new conversations** - Same API restrictions
❌ **Streaming responses** - Would work if we could send messages

## Alternative Approaches Considered

### 1. UI Automation (Not Implemented)
Instead of API calls, simulate user actions:
```typescript
// Inject message into textarea
const textarea = document.querySelector('#prompt-textarea');
textarea.value = message;
textarea.dispatchEvent(new Event('input', { bubbles: true }));

// Click send button
const sendButton = document.querySelector('[data-testid="send-button"]');
sendButton.click();
```

**Pros:** No sentinel tokens needed, uses ChatGPT's own logic
**Cons:** Fragile (UI selectors change), no programmatic control

### 2. Read-Only SubChats (Not Implemented)
Store SubChat context locally, open ChatGPT with pre-filled prompt when user wants to chat:
```typescript
// Create SubChat metadata
const subChat = {
  context: highlightedText,
  parentMessages: previousMessages,
};

// When user clicks "Chat", open ChatGPT with prompt
const prompt = `Context: ${subChat.context}\n\nQuestion: `;
window.open(`https://chatgpt.com/?q=${encodeURIComponent(prompt)}`);
```

**Pros:** Simple, reliable
**Cons:** Not seamless, loses multi-threading benefit

### 3. Conversation Forking (Recommended Alternative)
Instead of creating new conversations, allow forking at any point:
- Save conversation state at any message
- Load saved state to "rewind" conversation
- Explore different paths without creating new chats
- Compare different branches

**This became the inspiration for the "Notes" feature**

## Lessons Learned

1. **API-first is risky for third-party extensions**
   - Companies like OpenAI actively prevent automation
   - Anti-bot measures are sophisticated and dynamic
   - Better to work with what's exposed/readable

2. **Read > Write for extensions**
   - Reading data (GET requests) usually works fine
   - Writing data (POST with mutations) is heavily protected
   - Focus on enhancing reading/viewing experience

3. **UI automation is fragile**
   - DOM selectors change frequently
   - Companies actively fight automation
   - Not a sustainable approach

4. **Focus on value-add, not replication**
   - Don't try to replicate core ChatGPT functionality
   - Focus on enhancing existing capabilities
   - Export, organize, search, translate, summarize = better targets

## Code Preservation

All SubChat code remains in the codebase but is inactive. Key files:
- Thread management: `src/core/ThreadController.ts`
- UI components: `src/ui/SidebarPanel.ts`, `src/ui/ThreadView.ts`
- API integration: `src/content/chatgpt/api/conversation.ts`

These components may be useful for future features (e.g., Notes system uses similar patterns).

## Related Documentation

- [FETCH_INTERCEPTION_GUIDE.md](../FETCH_INTERCEPTION_GUIDE.md) - How we captured auth tokens
- [PROJECT_TRACKER.md](../PROJECT_TRACKER.md) - Development history
- [CLAUDE.md](../CLAUDE.md) - Original project guidelines

## Future Possibilities

If OpenAI ever provides official extension APIs or relaxes anti-bot measures, the SubChat feature could be revisited. The core architecture is sound and could be reactivated with minimal changes.

For now, we pivot to features that provide value without fighting the platform:
1. **Notes** - Highlight and annotate
2. **Export** - Beautiful exports in multiple formats
3. **Summarization** - Local AI summarization
4. **Translation** - Local AI translation

---

**End of Archive**
