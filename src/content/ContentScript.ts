/**
 * ContentScript - Main content script coordinator
 *
 * Key responsibilities:
 * 1. Detect platform and initialize provider
 * 2. Set up all managers (Highlight, Thread, UI)
 * 3. Wire event handlers between components
 * 4. Handle lifecycle (init, cleanup)
 * 5. Error handling and recovery
 */

import { ProviderFactory } from '../providers/ProviderFactory';
import { ThreadController } from '../core/ThreadController';
import { HighlightManager, CreateSubchatEvent } from './HighlightManager';
import { SidebarPanel } from '../ui/SidebarPanel';
import { AIProvider, UUID, PlatformType } from '../types';

/**
 * ContentScript initialization options
 */
interface ContentScriptOptions {
  /** Enable debug logging */
  debug?: boolean;

  /** Auto-open sidebar on first load */
  autoOpenSidebar?: boolean;
}

/**
 * ContentScript class
 *
 * Main coordinator for ThreadFlow content script
 */
export class ContentScript {
  /** AI provider instance */
  private provider: AIProvider | null = null;

  /** Thread controller */
  private threadController: ThreadController | null = null;

  /** Highlight manager */
  private highlightManager: HighlightManager | null = null;

  /** Sidebar panel */
  private sidebar: SidebarPanel | null = null;

  /** Whether script is initialized */
  private isInitialized = false;

  /** Current platform */
  private platform: PlatformType | null = null;

  /** Options */
  private options: ContentScriptOptions;

  /**
   * Constructor
   *
   * @param options Initialization options
   */
  constructor(options: ContentScriptOptions = {}) {
    this.options = {
      debug: false,
      autoOpenSidebar: false,
      ...options,
    };
  }

  /**
   * Initialize content script
   *
   * This is the main entry point
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) {
      this.log('Already initialized');
      return;
    }

    try {
      this.log('Initializing ThreadFlow content script...');

      // Step 1: Detect platform and create provider
      this.log('Step 1/5: Initializing provider...');
      await this.initializeProvider();
      this.log('✓ Provider initialized');

      // Step 2: Initialize thread controller
      this.log('Step 2/5: Initializing thread controller...');
      await this.initializeThreadController();
      this.log('✓ Thread controller initialized');

      // Step 3: Set up highlight manager
      this.log('Step 3/5: Setting up highlight manager...');
      this.initializeHighlightManager();
      this.log('✓ Highlight manager initialized');

      // Step 4: Set up sidebar
      this.log('Step 4/5: Setting up sidebar...');
      this.initializeSidebar();
      this.log('✓ Sidebar initialized');

      // Step 5: Wire event handlers
      this.log('Step 5/5: Wiring event handlers...');
      this.wireEventHandlers();
      this.log('✓ Event handlers wired');

      // Step 6: Auto-open sidebar if requested
      if (this.options.autoOpenSidebar) {
        this.sidebar?.open();
      }

      this.isInitialized = true;

      this.log('✅ ThreadFlow initialized successfully');

      // Show success notification
      this.showNotification('ThreadFlow is ready! Highlight text to create sub-chats.');

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('[ContentScript] Initialization failed:', error);
      console.error('[ContentScript] Error details:', {
        message: errorMessage,
        stack: error instanceof Error ? error.stack : undefined,
      });
      this.showNotification(`ThreadFlow failed to initialize: ${errorMessage}`, 'error');
      throw error;
    }
  }

  /**
   * Initialize AI provider
   */
  private async initializeProvider(): Promise<void> {
    this.log('Detecting platform...');

    // Detect and create provider
    this.provider = await ProviderFactory.create({
      debug: this.options.debug,
    });

    this.platform = this.provider.name;

    this.log(`✓ Provider initialized: ${this.platform}`);
  }

  /**
   * Initialize thread controller
   */
  private async initializeThreadController(): Promise<void> {
    this.log('Initializing thread controller...');

    this.threadController = new ThreadController();
    await this.threadController.initialize();

    this.log('✓ Thread controller initialized');
  }

  /**
   * Initialize highlight manager
   */
  private initializeHighlightManager(): void {
    if (!this.provider) {
      throw new Error('Provider not initialized');
    }

    this.log('Initializing highlight manager...');

    this.highlightManager = new HighlightManager(this.provider);

    this.log('✓ Highlight manager initialized');
  }

  /**
   * Initialize sidebar
   */
  private initializeSidebar(): void {
    if (!this.threadController) {
      throw new Error('Thread controller not initialized');
    }

    this.log('Initializing sidebar...');

    this.sidebar = new SidebarPanel(this.threadController, {
      onThreadClick: this.handleThreadClick.bind(this),
      onToggle: this.handleSidebarToggle.bind(this),
      onCreateThread: this.handleCreateThread.bind(this),
    });

    this.log('✓ Sidebar initialized');
  }

  /**
   * Wire event handlers between components
   */
  private wireEventHandlers(): void {
    if (!this.highlightManager) {
      throw new Error('Highlight manager not initialized');
    }

    this.log('Wiring event handlers...');

    // Highlight → Sub-chat creation
    this.highlightManager.onCreateSubchat(this.handleCreateSubchat.bind(this));

    this.log('✓ Event handlers wired');
  }

  /**
   * Handle sub-chat creation from highlight
   */
  private async handleCreateSubchat(event: CreateSubchatEvent): Promise<void> {
    if (!this.threadController || !this.platform) {
      this.log('Cannot create sub-chat: missing dependencies', 'error');
      return;
    }

    try {
      this.log('Creating sub-chat from highlight...');

      // For now, create as root thread (no parent)
      // TODO: Extract conversation history and detect current thread
      const parentMessages = await this.extractConversationHistory();

      // Create sub-thread
      const subThread = await this.threadController.createSubchat(
        crypto.randomUUID(), // Temporary: use dummy parent ID
        event.selection.text,
        parentMessages,
        this.platform
      );

      this.log(`✓ Sub-chat created: ${subThread.id}`);

      // Refresh sidebar
      this.sidebar?.refresh();

      // Open sidebar to show new thread
      this.sidebar?.open();

      // Show success notification
      this.showNotification(`Sub-chat created: "${subThread.title}"`);

    } catch (error) {
      console.error('[ContentScript] Failed to create sub-chat:', error);
      this.showNotification('Failed to create sub-chat', 'error');
    }
  }

  /**
   * Handle thread click in sidebar
   */
  private handleThreadClick(threadId: UUID): void {
    this.log(`Thread clicked: ${threadId}`);

    // TODO: Navigate to thread or open in split-view
    const thread = this.threadController?.getThread(threadId);
    if (thread) {
      this.log(`Thread: ${thread.title}`);
    }
  }

  /**
   * Handle sidebar toggle
   */
  private handleSidebarToggle(isOpen: boolean): void {
    this.log(`Sidebar ${isOpen ? 'opened' : 'closed'}`);
  }

  /**
   * Handle create new thread button
   */
  private handleCreateThread(): void {
    this.log('Create new thread clicked');

    // TODO: Show create thread dialog
    this.showNotification('Create thread functionality coming soon!');
  }

  /**
   * Extract conversation history from current page
   *
   * TODO: Implement actual extraction using provider
   */
  private async extractConversationHistory(): Promise<any[]> {
    if (!this.provider) return [];

    try {
      // Use provider to get history
      const history = await this.provider.getConversationHistory(20);
      return history;
    } catch (error) {
      this.log('Failed to extract conversation history', 'error');
      return [];
    }
  }

  /**
   * Show notification to user
   */
  private showNotification(message: string, type: 'success' | 'error' | 'info' = 'info'): void {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'threadflow-notification';
    notification.setAttribute('role', 'alert');
    notification.textContent = message;

    // Style based on type
    const colors = {
      success: '#10b981',
      error: '#ef4444',
      info: '#3b82f6',
    };

    Object.assign(notification.style, {
      position: 'fixed',
      top: '20px',
      right: '20px',
      padding: '12px 20px',
      background: colors[type],
      color: 'white',
      borderRadius: '8px',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      zIndex: '10001',
      fontSize: '14px',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      maxWidth: '300px',
      animation: 'threadflow-slide-in 0.3s ease',
    });

    // Add animation keyframes
    if (!document.getElementById('threadflow-notification-styles')) {
      const style = document.createElement('style');
      style.id = 'threadflow-notification-styles';
      style.textContent = `
        @keyframes threadflow-slide-in {
          from {
            transform: translateX(400px);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(notification);

    // Auto-remove after 3 seconds
    setTimeout(() => {
      notification.style.opacity = '0';
      notification.style.transform = 'translateX(400px)';
      setTimeout(() => {
        notification.remove();
      }, 300);
    }, 3000);
  }

  /**
   * Cleanup content script
   */
  cleanup(): void {
    this.log('Cleaning up...');

    this.highlightManager?.cleanup();
    this.sidebar?.cleanup();
    this.provider?.cleanup();
    this.threadController?.cleanup();

    this.isInitialized = false;

    this.log('✓ Cleanup complete');
  }

  /**
   * Log message (respects debug setting)
   */
  private log(message: string, level: 'log' | 'warn' | 'error' = 'log'): void {
    if (this.options.debug || level === 'error') {
      console[level](`[ThreadFlow]`, message);
    }
  }
}

export default ContentScript;
