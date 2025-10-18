/**
 * HighlightManager - Handles text selection and "Create Sub-chat" button
 *
 * Key responsibilities:
 * 1. Detect when user highlights text in AI responses
 * 2. Show "Create Sub-chat" button near selection
 * 3. Extract selected text and context
 * 4. Emit events for sub-chat creation
 */

import { AIProvider } from '../types';

/**
 * Selection info with context
 */
export interface SelectionInfo {
  /** Selected text */
  text: string;

  /** Selected range */
  range: Range;

  /** Parent message element */
  messageElement: Element | null;

  /** Message ID (if available) */
  messageId: string | null;

  /** Button position (absolute) */
  buttonPosition: { x: number; y: number };
}

/**
 * Event emitted when user clicks "Create Sub-chat"
 */
export interface CreateSubchatEvent {
  /** Selection info */
  selection: SelectionInfo;

  /** Timestamp */
  timestamp: number;
}

/**
 * HighlightManager class
 *
 * Manages text selection and sub-chat button UI
 */
export class HighlightManager {
  /** AI provider for platform-specific selectors */
  private provider: AIProvider;

  /** "Create Sub-chat" button element */
  private button: HTMLButtonElement | null = null;

  /** Current selection info */
  private currentSelection: SelectionInfo | null = null;

  /** Minimum selection length to show button */
  private readonly MIN_SELECTION_LENGTH = 10;

  /** Button offset from cursor (pixels) */
  private readonly BUTTON_OFFSET = { x: 0, y: 50 }; // Further below to avoid ChatGPT popup

  /** Event listeners */
  private listeners: Array<(event: CreateSubchatEvent) => void> = [];

  /**
   * Constructor
   *
   * @param provider AI provider for platform-specific behavior
   */
  constructor(provider: AIProvider) {
    this.provider = provider;
    this.initialize();
  }

  /**
   * Initialize highlight manager
   */
  private initialize(): void {
    // Listen for mouseup (more reliable than selectionchange)
    document.addEventListener('mouseup', this.handleMouseUp.bind(this));

    // Listen for clicks outside to hide button
    document.addEventListener('mousedown', this.handleDocumentClick.bind(this));

    // Create button (initially hidden)
    this.createButton();

    console.log('[HighlightManager] Initialized');
  }

  /**
   * Handle mouseup event (debounced to avoid conflicts)
   */
  private handleMouseUp(): void {
    // Small delay to let ChatGPT's popup show first
    setTimeout(() => {
      this.checkSelection();
    }, 100);
  }

  /**
   * Create "Create Sub-chat" button
   */
  private createButton(): void {
    this.button = document.createElement('button');
    this.button.id = 'threadflow-create-subchat-btn';
    this.button.textContent = '💬 Create Sub-chat';
    this.button.className = 'threadflow-subchat-button';

    // Style the button
    Object.assign(this.button.style, {
      position: 'absolute',
      display: 'none',
      padding: '8px 16px',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      border: 'none',
      borderRadius: '8px',
      cursor: 'pointer',
      fontSize: '14px',
      fontWeight: '500',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
      zIndex: '99999', // Higher than ChatGPT's popup (which is ~10000)
      transition: 'all 0.2s ease',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      pointerEvents: 'auto', // Ensure button is clickable
    });

    // Hover effect
    this.button.addEventListener('mouseenter', () => {
      if (this.button) {
        this.button.style.transform = 'translateY(-2px)';
        this.button.style.boxShadow = '0 6px 16px rgba(0, 0, 0, 0.2)';
      }
    });

    this.button.addEventListener('mouseleave', () => {
      if (this.button) {
        this.button.style.transform = 'translateY(0)';
        this.button.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
      }
    });

    // Click handler
    this.button.addEventListener('click', this.handleButtonClick.bind(this));

    // Add to document
    document.body.appendChild(this.button);
  }

  /**
   * Check current selection and show button if valid
   */
  private checkSelection(): void {
    const selection = window.getSelection();

    // No selection or empty
    if (!selection || selection.isCollapsed) {
      this.hideButton();
      return;
    }

    const selectedText = selection.toString().trim();

    // Selection too short
    if (selectedText.length < this.MIN_SELECTION_LENGTH) {
      this.hideButton();
      return;
    }

    // Check if selection is within AI message
    const messageElement = this.findMessageElement(selection);
    if (!messageElement) {
      this.hideButton();
      return;
    }

    // Get selection range
    const range = selection.getRangeAt(0);
    const rect = range.getBoundingClientRect();

    // Calculate button position
    const buttonPosition = {
      x: rect.left + rect.width / 2,
      y: rect.bottom + this.BUTTON_OFFSET.y + window.scrollY,
    };

    // Store selection info
    this.currentSelection = {
      text: selectedText,
      range,
      messageElement,
      messageId: this.extractMessageId(messageElement),
      buttonPosition,
    };

    // Show button
    this.showButton(buttonPosition);
  }

  /**
   * Find parent message element from selection
   *
   * @param selection Current selection
   * @returns Message element or null
   */
  private findMessageElement(selection: Selection): Element | null {
    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;

    // Get parent element (container might be text node)
    const element = container.nodeType === Node.TEXT_NODE
      ? container.parentElement
      : (container as Element);

    if (!element) return null;

    // Get provider selectors
    const selectors = this.provider.getSelectors();

    // Find closest message container
    // Try assistant message first (most common use case)
    const assistantMessage = element.closest(selectors.assistantMessage);
    if (assistantMessage) return assistantMessage;

    // Also allow highlighting user messages
    const userMessage = element.closest(selectors.userMessage);
    if (userMessage) return userMessage;

    return null;
  }

  /**
   * Extract message ID from element
   *
   * Platform-specific - tries common patterns
   *
   * @param element Message element
   * @returns Message ID or null
   */
  private extractMessageId(element: Element): string | null {
    // Try data-message-id attribute
    const messageId = element.getAttribute('data-message-id');
    if (messageId) return messageId;

    // Try id attribute
    const id = element.getAttribute('id');
    if (id) return id;

    // Generate fallback ID from element position
    const allMessages = Array.from(document.querySelectorAll(
      this.provider.getSelectors().messageContainer
    ));
    const index = allMessages.indexOf(element);

    return index >= 0 ? `message-${index}` : null;
  }

  /**
   * Show button at position
   *
   * @param position Button position
   */
  private showButton(position: { x: number; y: number }): void {
    if (!this.button) return;

    // Position button (centered horizontally)
    this.button.style.left = `${position.x}px`;
    this.button.style.top = `${position.y}px`;
    this.button.style.transform = 'translateX(-50%)';
    this.button.style.display = 'block';
  }

  /**
   * Hide button
   */
  private hideButton(): void {
    if (this.button) {
      this.button.style.display = 'none';
    }
    this.currentSelection = null;
  }

  /**
   * Handle button click
   */
  private handleButtonClick(event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();

    if (!this.currentSelection) return;

    // Emit event to listeners
    const createEvent: CreateSubchatEvent = {
      selection: this.currentSelection,
      timestamp: Date.now(),
    };

    this.listeners.forEach(listener => {
      try {
        listener(createEvent);
      } catch (error) {
        console.error('[HighlightManager] Listener error:', error);
      }
    });

    // Hide button after click
    this.hideButton();

    // Clear selection
    window.getSelection()?.removeAllRanges();

    console.log('[HighlightManager] Sub-chat creation triggered:', createEvent);
  }

  /**
   * Handle clicks outside selection
   */
  private handleDocumentClick(event: MouseEvent): void {
    // Don't hide if clicking the button itself
    if (this.button && this.button.contains(event.target as Node)) {
      return;
    }

    // Hide button on outside click
    this.hideButton();
  }

  /**
   * Add listener for sub-chat creation events
   *
   * @param listener Event listener
   */
  onCreateSubchat(listener: (event: CreateSubchatEvent) => void): void {
    this.listeners.push(listener);
  }

  /**
   * Remove listener
   *
   * @param listener Event listener to remove
   */
  removeListener(listener: (event: CreateSubchatEvent) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  /**
   * Cleanup manager
   */
  cleanup(): void {
    // Remove button
    if (this.button && this.button.parentNode) {
      this.button.parentNode.removeChild(this.button);
    }

    // Clear listeners
    this.listeners = [];

    console.log('[HighlightManager] Cleaned up');
  }
}

export default HighlightManager;
