# Technical Architecture Document
## ThreadFlow - Multi-Threaded Chat Extension

**Version:** 1.0
**Date:** October 16, 2025
**Status:** Design Phase

---

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [System Components](#system-components)
3. [Data Architecture](#data-architecture)
4. [API Integration](#api-integration)
5. [State Management](#state-management)
6. [Performance Considerations](#performance-considerations)
7. [Security & Privacy](#security--privacy)
8. [Deployment Strategy](#deployment-strategy)

---

## Architecture Overview

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Browser (Chrome)                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │  ChatGPT Page  │  │   Gemini Page   │  │  Extension      │  │
│  │                │  │                 │  │  Popup/Options  │  │
│  └────────┬───────┘  └────────┬────────┘  └────────┬────────┘  │
│           │                   │                     │            │
│           └───────────────────┴─────────────────────┘            │
│                              │                                   │
│  ┌───────────────────────────▼──────────────────────────────┐   │
│  │            Content Script Layer (Injected)               │   │
│  │  ┌─────────────┐ ┌──────────────┐ ┌──────────────────┐  │   │
│  │  │ UI Manager  │ │ Thread       │ │ Context          │  │   │
│  │  │ (Sidebar,   │ │ Controller   │ │ Extractor        │  │   │
│  │  │  Split-view)│ │              │ │                  │  │   │
│  │  └─────────────┘ └──────────────┘ └──────────────────┘  │   │
│  └───────────────────────────┬──────────────────────────────┘   │
│                              │                                   │
│  ┌───────────────────────────▼──────────────────────────────┐   │
│  │              Interceptor Layer                           │   │
│  │  ┌──────────────────┐ ┌─────────────────────────────┐   │   │
│  │  │ Fetch Interceptor│ │ DOM Event Listener          │   │   │
│  │  │ (API Calls)      │ │ (Text selection, clicks)    │   │   │
│  │  └──────────────────┘ └─────────────────────────────┘   │   │
│  └───────────────────────────┬──────────────────────────────┘   │
│                              │                                   │
│  ┌───────────────────────────▼──────────────────────────────┐   │
│  │           Background Service Worker                      │   │
│  │  ┌─────────────┐ ┌─────────────┐ ┌──────────────────┐   │   │
│  │  │ Storage     │ │ Message     │ │ State            │   │   │
│  │  │ Manager     │ │ Router      │ │ Synchronizer     │   │   │
│  │  └─────────────┘ └─────────────┘ └──────────────────┘   │   │
│  └───────────────────────────┬──────────────────────────────┘   │
│                              │                                   │
│  ┌───────────────────────────▼──────────────────────────────┐   │
│  │              Chrome Storage API                          │   │
│  │  ┌─────────────────┐    ┌────────────────────────────┐  │   │
│  │  │ chrome.storage  │    │  chrome.storage.sync       │  │   │
│  │  │ .local          │    │  (future: cloud sync)      │  │   │
│  │  │ • Threads       │    │  • User preferences        │  │   │
│  │  │ • Messages      │    │  • Settings                │  │   │
│  │  │ • Hierarchy     │    │                            │  │   │
│  │  └─────────────────┘    └────────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Technology Stack

**Core Technologies:**
- **Manifest:** V3 (modern Chrome extensions)
- **Language:** TypeScript (compile to JavaScript)
- **UI Framework:** Vanilla JS + Web Components (lightweight)
- **State Management:** Redux Toolkit (predictable state)
- **Styling:** Tailwind CSS + CSS Modules
- **Build Tool:** Vite (fast bundling)

**Libraries:**
- **UUID:** crypto.randomUUID() (built-in)
- **Markdown:** markdown-it (for export)
- **Sanitization:** DOMPurify (security)
- **Storage:** idb (IndexedDB wrapper for large data)
- **Testing:** Jest + Playwright

---

## System Components

### 1. Interceptor Layer

**Purpose:** Capture API calls and user interactions without breaking original functionality

#### Fetch Interceptor

```javascript
// scripts/interceptor/fetchInterceptor.js

const originalFetch = window.fetch;

window.fetch = async function(...args) {
  const [resource, config] = args;
  const url = typeof resource === 'string' ? resource : resource.url;

  // Call original first
  const response = await originalFetch(...args);

  // Intercept ChatGPT conversation API
  if (url.includes('/backend-api/conversation')) {
    const clonedResponse = response.clone();
    clonedResponse.json().then(data => {
      window.dispatchEvent(new CustomEvent('threadflow:message', {
        detail: { provider: 'chatgpt', data }
      }));
    }).catch(() => {});
  }

  // Intercept Gemini API
  if (url.includes('generativelanguage.googleapis.com')) {
    const clonedResponse = response.clone();
    clonedResponse.json().then(data => {
      window.dispatchEvent(new CustomEvent('threadflow:message', {
        detail: { provider: 'gemini', data }
      }));
    }).catch(() => {});
  }

  return response;
};
```

#### Selection Event Handler

```javascript
// scripts/content/selectionHandler.js

let selectionTimeout;
let currentSelection = null;

document.addEventListener('mouseup', () => {
  clearTimeout(selectionTimeout);

  selectionTimeout = setTimeout(() => {
    const selection = window.getSelection();
    const selectedText = selection.toString().trim();

    if (selectedText.length > 10) {
      // Check if selection is within AI response
      const parentElement = selection.anchorNode.parentElement;
      const isAIResponse = parentElement.closest('[data-message-author-role="assistant"]');

      if (isAIResponse) {
        currentSelection = {
          text: selectedText,
          element: parentElement,
          messageId: getMessageId(parentElement),
          range: selection.getRangeAt(0)
        };

        showSubchatButton(currentSelection);
      }
    }
  }, 300);
});

function showSubchatButton(selection) {
  // Create floating button near selection
  const button = createButton('Create Sub-chat', {
    position: getSelectionPosition(),
    onClick: () => createSubchat(selection)
  });

  document.body.appendChild(button);
}
```

---

### 2. Thread Controller

**Purpose:** Manage thread hierarchy, creation, navigation

```typescript
// scripts/core/ThreadController.ts

class ThreadController {
  private currentThreadId: string | null = null;
  private threadHierarchy: Map<string, Thread> = new Map();
  private activeSubchatId: string | null = null;

  constructor(
    private storage: StorageManager,
    private ui: UIManager
  ) {}

  async createSubchat(params: {
    parentThreadId: string;
    originMessageId: string;
    selectedText: string;
  }): Promise<Thread> {
    // 1. Generate new thread ID
    const subchatId = crypto.randomUUID();

    // 2. Get parent thread context
    const parentThread = await this.storage.getThread(params.parentThreadId);
    const contextMessages = this.extractContextUpToMessage(
      parentThread,
      params.originMessageId
    );

    // 3. Create sub-chat object
    const subchat: Thread = {
      id: subchatId,
      title: this.generateTitle(params.selectedText),
      messages: [],
      subThreads: [],
      parentThreadId: params.parentThreadId,
      originMessageId: params.originMessageId,
      originText: params.selectedText,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isPromoted: false,
      metadata: {
        provider: parentThread.metadata.provider,
        model: parentThread.metadata.model,
        color: this.assignColor(),
        position: this.getNextPosition(params.parentThreadId)
      }
    };

    // 4. Initialize with context
    await this.initializeSubchatContext(subchat, contextMessages);

    // 5. Update parent thread
    parentThread.subThreads.push(subchatId);
    await this.storage.saveThread(parentThread);

    // 6. Save new sub-chat
    await this.storage.saveThread(subchat);

    // 7. Update UI
    this.ui.addSubchatCard(subchat);
    this.ui.showVisualConnection(
      params.originMessageId,
      subchatId
    );

    return subchat;
  }

  async expandSubchat(subchatId: string): Promise<void> {
    // 1. Minimize currently expanded (if any)
    if (this.activeSubchatId) {
      await this.minimizeSubchat(this.activeSubchatId);
    }

    // 2. Get sub-chat and parent
    const subchat = await this.storage.getThread(subchatId);
    const parent = await this.storage.getThread(subchat.parentThreadId!);

    // 3. Transition to split-view
    await this.ui.transitionToSplitView({
      parentThread: parent,
      subchat: subchat,
      originHighlight: subchat.originMessageId
    });

    // 4. Update state
    this.activeSubchatId = subchatId;
  }

  async promoteSubchat(subchatId: string): Promise<void> {
    const subchat = await this.storage.getThread(subchatId);
    const oldParent = await this.storage.getThread(subchat.parentThreadId!);

    // 1. Mark as promoted
    subchat.isPromoted = true;
    subchat.metadata.position = 0;

    // 2. Update UI to show new hierarchy
    await this.ui.promoteThread(subchat, oldParent);

    // 3. Update state
    this.currentThreadId = subchatId;
    this.activeSubchatId = null;

    // 4. Save changes
    await this.storage.saveThread(subchat);
  }

  private extractContextUpToMessage(
    thread: Thread,
    messageId: string
  ): Message[] {
    const index = thread.messages.findIndex(m => m.id === messageId);
    return thread.messages.slice(0, index + 1);
  }

  private generateTitle(text: string): string {
    const words = text.split(' ').slice(0, 7);
    return words.join(' ') + (text.split(' ').length > 7 ? '...' : '');
  }

  private assignColor(): string {
    const colors = [
      '#3B82F6', '#10B981', '#F59E0B',
      '#EF4444', '#8B5CF6', '#EC4899'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
```

---

### 3. UI Manager

**Purpose:** Handle all UI rendering and interactions

```typescript
// scripts/ui/UIManager.ts

class UIManager {
  private sidebar: HTMLElement | null = null;
  private splitViewContainer: HTMLElement | null = null;

  constructor() {
    this.initializeSidebar();
  }

  private initializeSidebar(): void {
    // Create sidebar HTML
    this.sidebar = document.createElement('div');
    this.sidebar.id = 'threadflow-sidebar';
    this.sidebar.className = 'threadflow-sidebar collapsed';
    this.sidebar.innerHTML = `
      <div class="sidebar-header">
        <h3>Sub-chats</h3>
        <button id="collapse-sidebar">←</button>
      </div>
      <div class="sidebar-content"></div>
    `;

    document.body.appendChild(this.sidebar);

    // Inject CSS
    this.injectStyles();
  }

  addSubchatCard(thread: Thread): void {
    const card = this.createThreadCard(thread);
    const content = this.sidebar!.querySelector('.sidebar-content');
    content?.appendChild(card);

    // Show sidebar if hidden
    this.sidebar!.classList.remove('collapsed');
  }

  private createThreadCard(thread: Thread): HTMLElement {
    const card = document.createElement('div');
    card.className = 'thread-card';
    card.dataset.threadId = thread.id;
    card.style.borderLeft = `4px solid ${thread.metadata.color}`;

    const lastMessage = thread.messages[thread.messages.length - 1];
    const preview = lastMessage ?
      lastMessage.content.substring(0, 50) + '...' :
      'Start conversation';

    card.innerHTML = `
      <div class="card-header">
        <span class="thread-icon">🔗</span>
        <h4 class="thread-title" title="${thread.title}">
          ${thread.title}
        </h4>
      </div>
      <div class="card-meta">
        <span class="message-count">${thread.messages.length} messages</span>
        <span class="last-active">${this.formatTime(thread.updatedAt)}</span>
      </div>
      <div class="card-preview">${preview}</div>
    `;

    // Click handler
    card.addEventListener('click', () => {
      this.onThreadCardClick(thread.id);
    });

    return card;
  }

  async transitionToSplitView(params: {
    parentThread: Thread;
    subchat: Thread;
    originHighlight: string;
  }): Promise<void> {
    // 1. Create split-view container
    this.splitViewContainer = document.createElement('div');
    this.splitViewContainer.className = 'split-view-container';

    // 2. Clone parent thread (left side)
    const parentClone = this.cloneThreadView(params.parentThread);
    parentClone.className = 'parent-thread-dimmed';

    // 3. Highlight origin point
    const originElement = parentClone.querySelector(
      `[data-message-id="${params.originHighlight}"]`
    );
    originElement?.classList.add('origin-highlight');

    // 4. Create sub-chat view (right side)
    const subchatView = this.createSubchatView(params.subchat);

    // 5. Assemble split-view
    this.splitViewContainer.appendChild(parentClone);
    this.splitViewContainer.appendChild(subchatView);

    // 6. Replace main view
    const mainView = document.querySelector('main');
    mainView!.style.display = 'none';
    document.body.appendChild(this.splitViewContainer);

    // 7. Animate transition
    await this.animateSplitView();
  }

  private createSubchatView(thread: Thread): HTMLElement {
    const view = document.createElement('div');
    view.className = 'subchat-expanded';
    view.innerHTML = `
      <div class="subchat-header">
        <div class="breadcrumb">
          <span class="parent-link">Parent Thread</span>
          <span class="separator">›</span>
          <span class="current-thread">${thread.title}</span>
        </div>
        <div class="subchat-actions">
          <button class="btn-minimize">Minimize</button>
          <button class="btn-promote">Make Parent</button>
        </div>
      </div>
      <div class="subchat-messages">
        ${this.renderMessages(thread.messages)}
      </div>
      <div class="subchat-input">
        <textarea placeholder="Ask about: ${thread.originText}"></textarea>
        <button class="btn-send">Send</button>
      </div>
    `;

    return view;
  }

  showVisualConnection(
    originMessageId: string,
    subchatId: string
  ): void {
    // Draw SVG line from origin to subchat card
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.className = 'thread-connections';

    const originEl = document.querySelector(`[data-message-id="${originMessageId}"]`);
    const cardEl = document.querySelector(`[data-thread-id="${subchatId}"]`);

    if (originEl && cardEl) {
      const line = this.createConnectionLine(
        this.getElementCenter(originEl),
        this.getElementCenter(cardEl)
      );
      svg.appendChild(line);
      document.body.appendChild(svg);
    }
  }

  private injectStyles(): void {
    const style = document.createElement('style');
    style.textContent = `
      .threadflow-sidebar {
        position: fixed;
        right: 0;
        top: 0;
        width: 350px;
        height: 100vh;
        background: #1e1e1e;
        border-left: 1px solid #333;
        z-index: 10000;
        transition: transform 0.3s ease;
        display: flex;
        flex-direction: column;
      }

      .threadflow-sidebar.collapsed {
        transform: translateX(350px);
      }

      .sidebar-header {
        padding: 16px;
        border-bottom: 1px solid #333;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .sidebar-header h3 {
        color: #fff;
        font-size: 16px;
        margin: 0;
      }

      .sidebar-content {
        flex: 1;
        overflow-y: auto;
        padding: 8px;
      }

      .thread-card {
        background: #2a2a2a;
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 8px;
        cursor: pointer;
        transition: all 0.2s;
      }

      .thread-card:hover {
        background: #333;
        transform: translateX(-4px);
      }

      .card-header {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      .thread-title {
        color: #fff;
        font-size: 14px;
        margin: 0;
        flex: 1;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .card-meta {
        display: flex;
        justify-content: space-between;
        font-size: 11px;
        color: #888;
        margin-bottom: 8px;
      }

      .card-preview {
        font-size: 12px;
        color: #aaa;
        line-height: 1.4;
      }

      .split-view-container {
        display: flex;
        height: 100vh;
        gap: 2px;
        background: #000;
      }

      .parent-thread-dimmed {
        flex: 0 0 55%;
        opacity: 0.6;
        pointer-events: none;
        overflow-y: auto;
        background: #1e1e1e;
      }

      .subchat-expanded {
        flex: 1;
        display: flex;
        flex-direction: column;
        background: #1e1e1e;
      }

      .subchat-header {
        padding: 16px;
        border-bottom: 1px solid #333;
      }

      .breadcrumb {
        color: #888;
        font-size: 14px;
        margin-bottom: 12px;
      }

      .parent-link {
        cursor: pointer;
        text-decoration: underline;
      }

      .parent-link:hover {
        color: #fff;
      }

      .subchat-actions {
        display: flex;
        gap: 8px;
      }

      .origin-highlight {
        background: rgba(59, 130, 246, 0.2);
        border-left: 3px solid #3B82F6;
        animation: pulse 2s infinite;
      }

      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
    `;

    document.head.appendChild(style);
  }
}
```

---

### 4. Storage Manager

**Purpose:** Handle all data persistence operations

```typescript
// scripts/storage/StorageManager.ts

interface StorageSchema {
  threads: { [threadId: string]: Thread };
  hierarchy: { [threadId: string]: string[] }; // threadId -> childIds
  currentThread: string | null;
  settings: UserSettings;
}

class StorageManager {
  private cache: Map<string, Thread> = new Map();
  private saveQueue: Set<string> = new Set();
  private saveDebounceTimer: number | null = null;

  async getThread(threadId: string): Promise<Thread> {
    // Check cache first
    if (this.cache.has(threadId)) {
      return this.cache.get(threadId)!;
    }

    // Load from storage
    const result = await chrome.storage.local.get(['threads']);
    const thread = result.threads?.[threadId];

    if (!thread) {
      throw new Error(`Thread ${threadId} not found`);
    }

    // Cache it
    this.cache.set(threadId, thread);
    return thread;
  }

  async saveThread(thread: Thread): Promise<void> {
    // Update cache
    this.cache.set(thread.id, thread);

    // Add to save queue
    this.saveQueue.add(thread.id);

    // Debounced save
    this.debouncedSave();
  }

  private debouncedSave(): void {
    if (this.saveDebounceTimer) {
      clearTimeout(this.saveDebounceTimer);
    }

    this.saveDebounceTimer = window.setTimeout(async () => {
      await this.flushSaveQueue();
    }, 2000);
  }

  private async flushSaveQueue(): Promise<void> {
    if (this.saveQueue.size === 0) return;

    // Get current storage
    const result = await chrome.storage.local.get(['threads', 'hierarchy']);
    const threads = result.threads || {};
    const hierarchy = result.hierarchy || {};

    // Update threads from queue
    for (const threadId of this.saveQueue) {
      const thread = this.cache.get(threadId);
      if (thread) {
        threads[threadId] = thread;

        // Update hierarchy
        if (thread.parentThreadId) {
          if (!hierarchy[thread.parentThreadId]) {
            hierarchy[thread.parentThreadId] = [];
          }
          if (!hierarchy[thread.parentThreadId].includes(threadId)) {
            hierarchy[thread.parentThreadId].push(threadId);
          }
        }
      }
    }

    // Batch save
    await chrome.storage.local.set({ threads, hierarchy });

    // Clear queue
    this.saveQueue.clear();

    console.log('✅ Saved', Object.keys(threads).length, 'threads');
  }

  async getThreadHierarchy(rootThreadId: string): Promise<ThreadHierarchy> {
    const result = await chrome.storage.local.get(['threads', 'hierarchy']);
    const threads = result.threads || {};
    const hierarchy = result.hierarchy || {};

    const buildTree = (threadId: string): ThreadHierarchy => {
      const thread = threads[threadId];
      const childIds = hierarchy[threadId] || [];
      const children = childIds.map(buildTree);

      return {
        thread,
        children
      };
    };

    return buildTree(rootThreadId);
  }

  async exportThread(threadId: string, format: 'json' | 'markdown'): Promise<string> {
    const hierarchy = await this.getThreadHierarchy(threadId);

    if (format === 'json') {
      return JSON.stringify(hierarchy, null, 2);
    } else {
      return this.convertToMarkdown(hierarchy);
    }
  }

  private convertToMarkdown(
    hierarchy: ThreadHierarchy,
    depth: number = 0
  ): string {
    const indent = '#'.repeat(depth + 1);
    const thread = hierarchy.thread;

    let md = `${indent} ${thread.title}\n\n`;
    md += `_Created: ${new Date(thread.createdAt).toLocaleString()}_\n\n`;

    if (thread.originText) {
      md += `> Branched from: "${thread.originText}"\n\n`;
    }

    // Add messages
    for (const message of thread.messages) {
      md += `**${message.role === 'user' ? 'User' : 'AI'}**: ${message.content}\n\n`;
    }

    // Add children recursively
    for (const child of hierarchy.children) {
      md += this.convertToMarkdown(child, depth + 1);
    }

    return md;
  }

  async getStorageStats(): Promise<StorageStats> {
    const bytes = await chrome.storage.local.getBytesInUse(null);
    const result = await chrome.storage.local.get(['threads']);
    const threadCount = Object.keys(result.threads || {}).length;

    return {
      bytesUsed: bytes,
      megabytesUsed: (bytes / 1024 / 1024).toFixed(2),
      threadCount,
      quotaPercentage: (bytes / chrome.storage.local.QUOTA_BYTES) * 100
    };
  }
}
```

---

### 5. Context Extractor

**Purpose:** Extract relevant context for sub-chats without redundancy

```typescript
// scripts/core/ContextExtractor.ts

class ContextExtractor {
  extractContextForSubchat(
    parentThread: Thread,
    targetMessageId: string,
    selectedText: string
  ): ContextData {
    // 1. Get messages up to target
    const messageIndex = parentThread.messages.findIndex(
      m => m.id === targetMessageId
    );
    const relevantMessages = parentThread.messages.slice(0, messageIndex + 1);

    // 2. Summarize if too long
    const contextMessages = this.shouldSummarize(relevantMessages)
      ? this.summarizeContext(relevantMessages)
      : relevantMessages;

    // 3. Create focused system message
    const systemMessage: Message = {
      id: crypto.randomUUID(),
      role: 'system',
      content: this.createSystemPrompt(selectedText, contextMessages),
      timestamp: Date.now(),
      metadata: {}
    };

    return {
      systemMessage,
      contextMessages,
      focusText: selected Text
    };
  }

  private shouldSummarize(messages: Message[]): boolean {
    const totalTokens = this.estimateTokens(messages);
    return totalTokens > 2000; // Threshold
  }

  private summarizeContext(messages: Message[]): Message[] {
    // Keep first and last 2 messages, summarize middle
    if (messages.length <= 4) return messages;

    const first = messages.slice(0, 2);
    const middle = messages.slice(2, -2);
    const last = messages.slice(-2);

    const summary: Message = {
      id: 'summary-' + crypto.randomUUID(),
      role: 'system',
      content: `[Context Summary: ${middle.length} messages covering ${this.extractTopics(middle).join(', ')}]`,
      timestamp: Date.now(),
      metadata: { isSummary: true }
    };

    return [...first, summary, ...last];
  }

  private createSystemPrompt(
    focusText: string,
    context: Message[]
  ): string {
    return `You are continuing a conversation in a focused sub-thread.

Previous conversation context:
${context.map(m => `${m.role}: ${m.content.substring(0, 200)}`).join('\n')}

The user has highlighted this specific text to explore further:
"${focusText}"

Focus on this topic while referencing the previous context as needed. Avoid repeating information already covered unless specifically asked.`;
  }

  private extractTopics(messages: Message[]): string[] {
    // Simple keyword extraction
    const allText = messages.map(m => m.content).join(' ');
    const words = allText.split(' ');
    const topics = new Set<string>();

    // Extract capitalized phrases (crude topic detection)
    for (let i = 0; i < words.length - 1; i++) {
      const word = words[i];
      if (/^[A-Z]/.test(word) && word.length > 3) {
        topics.add(word);
      }
    }

    return Array.from(topics).slice(0, 5);
  }

  private estimateTokens(messages: Message[]): number {
    const text = messages.map(m => m.content).join(' ');
    return Math.ceil(text.length / 4); // Rough estimate
  }
}
```

---

## Data Architecture

### Storage Strategy

**Two-Tier Storage:**

1. **chrome.storage.local** (Primary, unlimited)
   - All thread data
   - Message history
   - Hierarchy relationships
   - User settings

2. **chrome.storage.sync** (Future, limited to 100KB)
   - User preferences only
   - Feature flags
   - Cross-device settings (V2.0)

**Why not sync threads?**
- Threads can be MB in size (exceeds sync quota)
- Conflict resolution complex for hierarchical data
- Local storage sufficient for MVP
- V2.0: Use cloud backend for cross-device sync

### Database Schema

```typescript
// Storage structure
interface ChromeStorage {
  // Main thread storage
  threads: {
    [threadId: string]: Thread;
  };

  // Hierarchy mapping (for quick lookups)
  hierarchy: {
    [parentId: string]: string[]; // child thread IDs
  };

  // Current state
  currentThread: string | null;
  activeSubchat: string | null;

  // User settings
  settings: {
    sidebarCollapsed: boolean;
    autoSave: boolean;
    defaultColor: string;
    exportFormat: 'markdown' | 'json';
    maxThreadDepth: number;
  };

  // Metadata
  meta: {
    version: string;
    lastSync: number;
    installDate: number;
  };
}

// Thread object (detailed)
interface Thread {
  // Identity
  id: string;                    // UUID v4
  title: string;                 // Display title

  // Content
  messages: Message[];           // All messages in thread

  // Hierarchy
  subThreads: string[];          // Child thread IDs
  parentThreadId: string | null; // Parent thread ID (null = root)

  // Origin
  originMessageId: string | null; // Parent message this branched from
  originText: string | null;      // Highlighted text

  // Timestamps
  createdAt: number;             // Unix timestamp
  updatedAt: number;             // Last modification

  // State
  isPromoted: boolean;           // Was sub-chat promoted to parent?

  // Metadata
  metadata: {
    provider: 'chatgpt' | 'gemini';
    model: string;               // gpt-4, gemini-pro, etc.
    color: string;               // Hex color for UI
    position: number;            // Order in sidebar
    depth: number;               // Nesting level (0 = root)
  };
}

interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  metadata: {
    modelSlug?: string;
    tokens?: number;
    isSummary?: boolean;
  };
}
```

### Indexing Strategy

**Primary Indices:**
```javascript
// Thread by ID (O(1) lookup)
threads[threadId]

// Children by parent (O(1) lookup)
hierarchy[parentId] // returns string[]
```

**Search Indices (Future):**
```javascript
// Full-text search index
searchIndex: {
  [word: string]: string[]; // word -> threadIds
}

// Date index
dateIndex: {
  [date: string]: string[]; // YYYY-MM-DD -> threadIds
}
```

---

## API Integration

### Provider Abstraction Layer

```typescript
// scripts/providers/Provider.ts

interface AIProvider {
  name: 'chatgpt' | 'gemini';
  initialize(): Promise<void>;
  sendMessage(threadId: string, message: string): Promise<void>;
  getConversationHistory(): Promise<Message[]>;
  getAuthToken(): Promise<string>;
}

// ChatGPT Implementation
class ChatGPTProvider implements AIProvider {
  name = 'chatgpt' as const;

  async initialize(): Promise<void> {
    // Inject fetch interceptor
    this.injectInterceptor();

    // Get auth token
    const token = await this.getAuthToken();
    console.log('✅ ChatGPT initialized');
  }

  async sendMessage(threadId: string, message: string): Promise<void> {
    const token = await this.getAuthToken();

    const response = await fetch(
      'https://chat.openai.com/backend-api/conversation',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          action: 'next',
          messages: [{
            id: crypto.randomUUID(),
            author: { role: 'user' },
            content: { content_type: 'text', parts: [message] }
          }],
          parent_message_id: this.getLastMessageId(threadId),
          model: 'gpt-4'
        })
      }
    );

    // Handle streaming response
    await this.handleStreamingResponse(response, threadId);
  }

  async getAuthToken(): Promise<string> {
    const result = await chrome.storage.sync.get(['chatgpt_token']);
    return result.chatgpt_token;
  }

  private injectInterceptor(): void {
    // Intercept /api/auth/session for token
    // Intercept /backend-api/conversation for messages
  }
}

// Gemini Implementation
class GeminiProvider implements AIProvider {
  name = 'gemini' as const;

  async initialize(): Promise<void> {
    // Similar to ChatGPT but different endpoints
    this.injectInterceptor();
    const token = await this.getAuthToken();
    console.log('✅ Gemini initialized');
  }

  async sendMessage(threadId: string, message: string): Promise<void> {
    const apiKey = await this.getAuthToken();

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: message }] }]
        })
      }
    );

    const data = await response.json();
    // Process response
  }

  async getAuthToken(): Promise<string> {
    // Extract from Gemini page or intercepted calls
    const result = await chrome.storage.sync.get(['gemini_token']);
    return result.gemini_token;
  }
}

// Provider Factory
class ProviderFactory {
  static create(providerName: 'chatgpt' | 'gemini'): AIProvider {
    switch (providerName) {
      case 'chatgpt':
        return new ChatGPTProvider();
      case 'gemini':
        return new GeminiProvider();
      default:
        throw new Error(`Unknown provider: ${providerName}`);
    }
  }

  static detect(): 'chatgpt' | 'gemini' {
    const hostname = window.location.hostname;
    if (hostname.includes('chat.openai.com')) return 'chatgpt';
    if (hostname.includes('gemini.google.com')) return 'gemini';
    throw new Error('Unsupported platform');
  }
}
```

---

## State Management

### Redux Store Structure

```typescript
// scripts/store/store.ts

interface RootState {
  threads: ThreadsState;
  ui: UIState;
  settings: SettingsState;
}

interface ThreadsState {
  byId: { [threadId: string]: Thread };
  allIds: string[];
  currentThreadId: string | null;
  activeSubchatId: string | null;
  hierarchy: { [parentId: string]: string[] };
  loading: boolean;
  error: string | null;
}

interface UIState {
  sidebarOpen: boolean;
  splitViewActive: boolean;
  selectedThreadId: string | null;
  highlightedMessageId: string | null;
  showSubchatButton: boolean;
  selectionData: SelectionData | null;
}

interface SettingsState {
  autoSave: boolean;
  maxThreadDepth: number;
  defaultColor: string;
  exportFormat: 'markdown' | 'json';
  provider: 'chatgpt' | 'gemini';
}

// Actions
const threadsSlice = createSlice({
  name: 'threads',
  initialState,
  reducers: {
    addThread(state, action: PayloadAction<Thread>) {
      state.byId[action.payload.id] = action.payload;
      state.allIds.push(action.payload.id);
    },

    updateThread(state, action: PayloadAction<Partial<Thread> & { id: string }>) {
      const thread = state.byId[action.payload.id];
      if (thread) {
        Object.assign(thread, action.payload);
        thread.updatedAt = Date.now();
      }
    },

    setCurrentThread(state, action: PayloadAction<string>) {
      state.currentThreadId = action.payload;
    },

    expandSubchat(state, action: PayloadAction<string>) {
      state.activeSubchatId = action.payload;
    },

    promoteSubchat(state, action: PayloadAction<string>) {
      const thread = state.byId[action.payload];
      if (thread) {
        thread.isPromoted = true;
        state.currentThreadId = action.payload;
        state.activeSubchatId = null;
      }
    }
  }
});
```

---

## Performance Considerations

### Optimization Strategies

1. **Lazy Loading**
   - Only load thread when expanded
   - Don't render all messages in sidebar (preview only)
   - Virtual scrolling for long conversations

2. **Debouncing**
   - Auto-save debounced 2s
   - Search input debounced 500ms
   - Selection handler debounced 300ms

3. **Caching**
   - In-memory cache for active threads
   - LRU eviction for old threads
   - Cache invalidation on updates

4. **Batch Operations**
   - Batch storage writes (save queue)
   - Batch DOM updates (requestAnimationFrame)
   - Batch event listeners

5. **Code Splitting**
   - Load modules on-demand
   - Separate bundles for ChatGPT/Gemini
   - Defer non-critical features

### Performance Targets

| Metric | Target | Critical |
|--------|--------|----------|
| Thread creation | <300ms | <500ms |
| Split-view transition | <200ms | <400ms |
| Auto-save | <100ms | <200ms |
| Sidebar render | <150ms | <300ms |
| Export (100 msgs) | <1s | <2s |
| Memory usage | <50MB | <100MB |

---

## Security & Privacy

### Security Measures

1. **Content Security Policy**
   ```json
   "content_security_policy": {
     "extension_pages": "script-src 'self'; object-src 'self'"
   }
   ```

2. **Input Sanitization**
   ```typescript
   import DOMPurify from 'dompurify';

   function sanitizeContent(html: string): string {
     return DOMPurify.sanitize(html, {
       ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'code', 'pre'],
       ALLOWED_ATTR: []
     });
   }
   ```

3. **XSS Prevention**
   - Never use `innerHTML` with user content
   - Always use `textContent` or sanitized HTML
   - Validate all user inputs

4. **Token Security**
   - Tokens stored in chrome.storage.sync (encrypted by Chrome)
   - Never log tokens
   - Clear tokens on logout

### Privacy Policy

**Data Collection:**
- ❌ No server-side storage
- ❌ No analytics tracking
- ❌ No personal data sent to third parties
- ✅ All data stored locally only

**Data Retention:**
- User controls all data
- Can delete anytime
- Export before deletion

**Third-Party Access:**
- Only communicates with ChatGPT/Gemini APIs
- No other external services

---

## Deployment Strategy

### Build Process

```bash
# Development
npm run dev      # Watch mode, hot reload

# Production
npm run build    # Minified, optimized

# Testing
npm run test     # Unit tests
npm run e2e      # End-to-end tests

# Package
npm run package  # Create .zip for Chrome Web Store
```

### Manifest Configuration

```json
{
  "manifest_version": 3,
  "name": "ThreadFlow",
  "version": "1.0.0",
  "description": "Multi-threaded conversations for ChatGPT & Gemini",

  "permissions": [
    "storage",
    "unlimitedStorage"
  ],

  "host_permissions": [
    "https://chat.openai.com/*",
    "https://gemini.google.com/*"
  ],

  "background": {
    "service_worker": "background.js",
    "type": "module"
  },

  "content_scripts": [{
    "matches": [
      "https://chat.openai.com/*",
      "https://gemini.google.com/*"
    ],
    "js": [
      "interceptor.js",
      "content.js"
    ],
    "css": ["styles.css"],
    "run_at": "document_start"
  }],

  "web_accessible_resources": [{
    "resources": ["assets/*"],
    "matches": ["<all_urls>"]
  }]
}
```

### Release Process

1. **Version Bump**
   - Update manifest.json version
   - Update package.json version
   - Tag git commit

2. **Build & Test**
   - Run full test suite
   - Manual testing on both platforms
   - Performance profiling

3. **Package**
   - Create production build
   - Generate .zip file
   - Verify package contents

4. **Submit**
   - Upload to Chrome Web Store
   - Fill out listing details
   - Submit for review (1-3 days)

5. **Monitor**
   - Watch error reports
   - Monitor user feedback
   - Track metrics

---

**Next Document:** [03_UI_UX_SPECIFICATIONS.md](./03_UI_UX_SPECIFICATIONS.md)
