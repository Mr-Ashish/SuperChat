/**
 * SidebarPanel - Manages the thread sidebar UI
 *
 * Key responsibilities:
 * 1. Inject sidebar into page DOM
 * 2. Display thread list and hierarchy
 * 3. Handle toggle open/close
 * 4. Responsive design (300-400px width)
 * 5. Accessibility (WCAG 2.1 AA)
 */

import { Thread, UUID } from '../types';
import { ThreadController } from '../core/ThreadController';

/**
 * Sidebar state
 */
interface SidebarState {
  /** Whether sidebar is open */
  isOpen: boolean;

  /** Current width in pixels */
  width: number;

  /** Whether sidebar is pinned */
  isPinned: boolean;

  /** Active thread ID */
  activeThreadId: UUID | null;
}

/**
 * Sidebar event types
 */
export interface SidebarEvents {
  /** Thread clicked */
  onThreadClick: (threadId: UUID) => void;

  /** Toggle button clicked */
  onToggle: (isOpen: boolean) => void;

  /** Create new thread */
  onCreateThread: () => void;

  /** Delete thread */
  onDeleteThread?: (threadId: UUID) => void;
}

/**
 * SidebarPanel class
 *
 * Manages the ThreadFlow sidebar UI component
 */
export class SidebarPanel {
  /** Thread controller */
  private threadController: ThreadController;

  /** Sidebar container element */
  private container: HTMLDivElement | null = null;

  /** Toggle button element */
  private toggleButton: HTMLButtonElement | null = null;

  /** Thread list element */
  private threadList: HTMLDivElement | null = null;

  /** Current state */
  private state: SidebarState = {
    isOpen: false,
    width: 350,
    isPinned: false,
    activeThreadId: null,
  };

  /** Event handlers */
  private events: Partial<SidebarEvents> = {};

  /** Default sidebar width */
  private readonly DEFAULT_WIDTH = 350;

  /** Minimum sidebar width */
  private readonly MIN_WIDTH = 300;

  /** Maximum sidebar width */
  private readonly MAX_WIDTH = 500;

  /**
   * Constructor
   *
   * @param threadController Thread controller instance
   * @param events Event handlers
   */
  constructor(threadController: ThreadController, events?: Partial<SidebarEvents>) {
    this.threadController = threadController;
    this.events = events || {};
    this.initialize();
  }

  /**
   * Initialize sidebar
   */
  private initialize(): void {
    this.createSidebar();
    this.createToggleButton();
    this.injectStyles();

    console.log('[SidebarPanel] Initialized');
  }

  /**
   * Create sidebar DOM structure
   */
  private createSidebar(): void {
    // Main container
    this.container = document.createElement('div');
    this.container.id = 'threadflow-sidebar';
    this.container.className = 'threadflow-sidebar';
    this.container.setAttribute('role', 'complementary');
    this.container.setAttribute('aria-label', 'Thread navigation');

    // Header
    const header = this.createHeader();
    this.container.appendChild(header);

    // Thread list container
    this.threadList = document.createElement('div');
    this.threadList.className = 'threadflow-thread-list';
    this.threadList.setAttribute('role', 'list');
    this.container.appendChild(this.threadList);

    // Add to page
    document.body.appendChild(this.container);

    // Initially hidden
    this.container.style.transform = 'translateX(100%)';
  }

  /**
   * Create sidebar header
   */
  private createHeader(): HTMLDivElement {
    const header = document.createElement('div');
    header.className = 'threadflow-sidebar-header';

    // Title
    const title = document.createElement('h2');
    title.textContent = 'ThreadFlow';
    title.className = 'threadflow-sidebar-title';

    // Close button
    const closeBtn = document.createElement('button');
    closeBtn.innerHTML = '✕';
    closeBtn.className = 'threadflow-close-btn';
    closeBtn.setAttribute('aria-label', 'Close sidebar');
    closeBtn.addEventListener('click', () => this.close());

    // New thread button
    const newThreadBtn = document.createElement('button');
    newThreadBtn.innerHTML = '➕';
    newThreadBtn.className = 'threadflow-new-thread-btn';
    newThreadBtn.setAttribute('aria-label', 'Create new thread');
    newThreadBtn.addEventListener('click', () => {
      if (this.events.onCreateThread) {
        this.events.onCreateThread();
      }
    });

    header.appendChild(title);
    header.appendChild(newThreadBtn);
    header.appendChild(closeBtn);

    return header;
  }

  /**
   * Create toggle button
   */
  private createToggleButton(): void {
    this.toggleButton = document.createElement('button');
    this.toggleButton.id = 'threadflow-toggle-btn';
    this.toggleButton.className = 'threadflow-toggle-btn';
    this.toggleButton.innerHTML = '💬';
    this.toggleButton.setAttribute('aria-label', 'Toggle thread sidebar');
    this.toggleButton.setAttribute('aria-expanded', 'false');

    this.toggleButton.addEventListener('click', () => this.toggle());

    document.body.appendChild(this.toggleButton);
  }

  /**
   * Inject CSS styles
   */
  private injectStyles(): void {
    const styleId = 'threadflow-sidebar-styles';

    // Don't inject twice
    if (document.getElementById(styleId)) return;

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      /* Sidebar Container */
      .threadflow-sidebar {
        position: fixed;
        top: 0;
        right: 0;
        width: ${this.DEFAULT_WIDTH}px;
        height: 100vh;
        background: white;
        border-left: 1px solid #e5e7eb;
        box-shadow: -4px 0 24px rgba(0, 0, 0, 0.1);
        z-index: 9999;
        display: flex;
        flex-direction: column;
        transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        font-family: system-ui, -apple-system, sans-serif;
      }

      /* Dark mode support */
      @media (prefers-color-scheme: dark) {
        .threadflow-sidebar {
          background: #1f2937;
          border-left-color: #374151;
          color: #f3f4f6;
        }
      }

      /* Sidebar Header */
      .threadflow-sidebar-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 16px;
        border-bottom: 1px solid #e5e7eb;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
      }

      .threadflow-sidebar-title {
        margin: 0;
        font-size: 18px;
        font-weight: 600;
      }

      .threadflow-close-btn,
      .threadflow-new-thread-btn {
        background: rgba(255, 255, 255, 0.2);
        border: none;
        color: white;
        width: 32px;
        height: 32px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: background 0.2s ease;
      }

      .threadflow-close-btn:hover,
      .threadflow-new-thread-btn:hover {
        background: rgba(255, 255, 255, 0.3);
      }

      .threadflow-close-btn:focus,
      .threadflow-new-thread-btn:focus {
        outline: 2px solid white;
        outline-offset: 2px;
      }

      /* Thread List */
      .threadflow-thread-list {
        flex: 1;
        overflow-y: auto;
        padding: 12px;
      }

      .threadflow-thread-item {
        padding: 12px;
        margin-bottom: 8px;
        background: #f9fafb;
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        cursor: pointer;
        transition: all 0.2s ease;
      }

      .threadflow-thread-item:hover {
        background: #f3f4f6;
        border-color: #d1d5db;
        transform: translateX(-2px);
      }

      .threadflow-thread-item.active {
        background: #ede9fe;
        border-color: #a78bfa;
      }

      .threadflow-thread-title {
        font-size: 14px;
        font-weight: 500;
        margin: 0 0 4px 0;
        color: #111827;
      }

      .threadflow-thread-meta {
        font-size: 12px;
        color: #6b7280;
      }

      @media (prefers-color-scheme: dark) {
        .threadflow-thread-item {
          background: #374151;
          border-color: #4b5563;
        }

        .threadflow-thread-item:hover {
          background: #4b5563;
        }

        .threadflow-thread-item.active {
          background: #4c1d95;
          border-color: #7c3aed;
        }

        .threadflow-thread-title {
          color: #f3f4f6;
        }

        .threadflow-thread-meta {
          color: #9ca3af;
        }
      }

      /* Toggle Button */
      .threadflow-toggle-btn {
        position: fixed;
        top: 50%;
        right: 20px;
        transform: translateY(-50%);
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border: none;
        color: white;
        font-size: 24px;
        cursor: pointer;
        box-shadow: 0 4px 16px rgba(0, 0, 0, 0.2);
        z-index: 9998;
        transition: all 0.3s ease;
      }

      .threadflow-toggle-btn:hover {
        transform: translateY(-50%) scale(1.1);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
      }

      .threadflow-toggle-btn:focus {
        outline: 2px solid #667eea;
        outline-offset: 4px;
      }

      /* Animations */
      @media (prefers-reduced-motion: reduce) {
        .threadflow-sidebar,
        .threadflow-toggle-btn,
        .threadflow-thread-item {
          transition: none !important;
        }
      }

      /* Empty State */
      .threadflow-empty-state {
        padding: 40px 20px;
        text-align: center;
        color: #6b7280;
      }

      .threadflow-empty-state-icon {
        font-size: 48px;
        margin-bottom: 12px;
      }

      .threadflow-empty-state-text {
        font-size: 14px;
      }
    `;

    document.head.appendChild(style);
  }

  /**
   * Toggle sidebar open/close
   */
  toggle(): void {
    if (this.state.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  /**
   * Open sidebar
   */
  open(): void {
    if (!this.container) return;

    this.state.isOpen = true;
    this.container.style.transform = 'translateX(0)';

    if (this.toggleButton) {
      this.toggleButton.setAttribute('aria-expanded', 'true');
    }

    // Render threads
    this.render();

    if (this.events.onToggle) {
      this.events.onToggle(true);
    }

    console.log('[SidebarPanel] Opened');
  }

  /**
   * Close sidebar
   */
  close(): void {
    if (!this.container) return;

    this.state.isOpen = false;
    this.container.style.transform = 'translateX(100%)';

    if (this.toggleButton) {
      this.toggleButton.setAttribute('aria-expanded', 'false');
    }

    if (this.events.onToggle) {
      this.events.onToggle(false);
    }

    console.log('[SidebarPanel] Closed');
  }

  /**
   * Render thread list
   */
  render(): void {
    if (!this.threadList) return;

    // Clear existing content
    this.threadList.innerHTML = '';

    // Get all threads
    const threads = this.threadController.getAllThreads();

    if (threads.length === 0) {
      // Show empty state
      const emptyState = document.createElement('div');
      emptyState.className = 'threadflow-empty-state';
      emptyState.innerHTML = `
        <div class="threadflow-empty-state-icon">💬</div>
        <div class="threadflow-empty-state-text">
          No threads yet.<br>
          Highlight text in a message to create a sub-chat!
        </div>
      `;
      this.threadList.appendChild(emptyState);
      return;
    }

    // Render each thread
    threads.forEach(thread => {
      const threadItem = this.createThreadItem(thread);
      this.threadList!.appendChild(threadItem);
    });
  }

  /**
   * Create thread list item
   */
  private createThreadItem(thread: Thread): HTMLDivElement {
    const item = document.createElement('div');
    item.className = 'threadflow-thread-item';
    item.setAttribute('role', 'listitem');
    item.setAttribute('data-thread-id', thread.id);

    if (thread.id === this.state.activeThreadId) {
      item.classList.add('active');
    }

    // Content container (for title + meta)
    const content = document.createElement('div');
    content.className = 'threadflow-thread-content';

    // Title
    const title = document.createElement('div');
    title.className = 'threadflow-thread-title';
    title.textContent = thread.title;

    // Metadata
    const meta = document.createElement('div');
    meta.className = 'threadflow-thread-meta';
    const messageCount = thread.messages.length;
    const timeAgo = this.formatTimeAgo(thread.updatedAt);
    meta.textContent = `${messageCount} messages • ${timeAgo}`;

    content.appendChild(title);
    content.appendChild(meta);

    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'threadflow-thread-delete';
    deleteBtn.innerHTML = '×'; // Unicode × symbol
    deleteBtn.setAttribute('aria-label', `Delete thread: ${thread.title}`);
    deleteBtn.setAttribute('title', 'Delete thread');

    // Delete handler (prevent event bubbling)
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation(); // Don't trigger thread click
      this.handleDeleteThread(thread.id, thread.title);
    });

    // Click handler for content area
    content.addEventListener('click', () => {
      this.setActiveThread(thread.id);
      if (this.events.onThreadClick) {
        this.events.onThreadClick(thread.id);
      }
    });

    item.appendChild(content);
    item.appendChild(deleteBtn);

    return item;
  }

  /**
   * Set active thread
   */
  setActiveThread(threadId: UUID): void {
    this.state.activeThreadId = threadId;
    this.render();
  }

  /**
   * Format timestamp to relative time
   */
  private formatTimeAgo(timestamp: number): string {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);

    if (seconds < 60) return 'just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`;

    return new Date(timestamp).toLocaleDateString();
  }

  /**
   * Handle delete thread
   */
  private handleDeleteThread(threadId: UUID, threadTitle: string): void {
    // Confirm deletion
    const confirmed = window.confirm(`Delete "${threadTitle}"?\n\nThis cannot be undone.`);

    if (confirmed && this.events.onDeleteThread) {
      this.events.onDeleteThread(threadId);
    }
  }

  /**
   * Refresh thread list
   */
  refresh(): void {
    if (this.state.isOpen) {
      this.render();
    }
  }

  /**
   * Get sidebar container element
   */
  getElement(): HTMLElement | null {
    return this.container;
  }

  /**
   * Hide thread list (show thread view instead)
   */
  hideThreadList(): void {
    if (this.threadList) {
      this.threadList.style.display = 'none';
    }
  }

  /**
   * Show thread list (hide thread view)
   */
  showThreadList(): void {
    if (this.threadList) {
      this.threadList.style.display = 'block';
    }
  }

  /**
   * Cleanup sidebar
   */
  cleanup(): void {
    if (this.container && this.container.parentNode) {
      this.container.parentNode.removeChild(this.container);
    }

    if (this.toggleButton && this.toggleButton.parentNode) {
      this.toggleButton.parentNode.removeChild(this.toggleButton);
    }

    console.log('[SidebarPanel] Cleaned up');
  }
}

export default SidebarPanel;
