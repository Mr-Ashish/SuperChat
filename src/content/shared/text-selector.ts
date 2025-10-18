/**
 * Text Selector - Handles text selection and copy button display
 * Shared utility used by both ChatGPT and Gemini content scripts
 */

import type { Platform } from '../../types/index';
import { logger } from '../../utils/logger';
import DOMPurify from 'dompurify';

interface SelectionPosition {
  x: number;
  y: number;
}

export class TextSelector {
  private copyButton: HTMLElement | null = null;
  private selectionTimeout: number | null = null;
  private platform: Platform;
  private currentSelection: string = '';

  constructor(platform: Platform) {
    this.platform = platform;
    this.init();
  }

  private init(): void {
    // Listen for text selection
    document.addEventListener('mouseup', () => this.handleMouseUp());
    document.addEventListener('selectionchange', () =>
      this.handleSelectionChange()
    );

    // Remove button when clicking elsewhere
    document.addEventListener('click', (e) => {
      if (this.copyButton && !this.copyButton.contains(e.target as Node)) {
        this.removeCopyButton();
      }
    });

    logger.info(`TextSelector initialized for ${this.platform}`);
  }

  private handleMouseUp(): void {
    // Debounce to avoid showing button on accidental selections
    if (this.selectionTimeout) {
      clearTimeout(this.selectionTimeout);
    }

    this.selectionTimeout = window.setTimeout(() => {
      this.checkSelection();
    }, 300);
  }

  private handleSelectionChange(): void {
    const selection = window.getSelection();
    if (!selection || selection.toString().trim().length === 0) {
      this.removeCopyButton();
    }
  }

  private checkSelection(): void {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      return;
    }

    const selectedText = selection.toString().trim();

    // Only show button for selections longer than 10 characters
    if (selectedText.length < 10) {
      this.removeCopyButton();
      return;
    }

    // Check if selection is within an AI response
    const range = selection.getRangeAt(0);
    const container = range.commonAncestorContainer;
    const parentElement =
      container.nodeType === Node.TEXT_NODE
        ? (container.parentElement as HTMLElement)
        : (container as HTMLElement);

    if (!this.isInAIResponse(parentElement)) {
      this.removeCopyButton();
      return;
    }

    // Store current selection and show copy button
    this.currentSelection = selectedText;
    const position = this.getSelectionPosition(range);
    this.showCopyButton(position);
  }

  /**
   * Check if element is within an AI response
   * Override this method for platform-specific logic
   */
  protected isInAIResponse(element: HTMLElement): boolean {
    // Default implementation - can be overridden by platform-specific classes
    return (
      element.closest('[data-message-author-role="assistant"]') !== null ||
      element.closest('.model-response') !== null ||
      element.closest('.assistant-message') !== null
    );
  }

  private getSelectionPosition(range: Range): SelectionPosition {
    const rect = range.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.bottom + window.scrollY + 10, // 10px below selection
    };
  }

  private showCopyButton(position: SelectionPosition): void {
    // Remove existing button if any
    this.removeCopyButton();

    // Create button
    this.copyButton = document.createElement('button');
    this.copyButton.className = 'threadflow-copy-button';
    this.copyButton.innerHTML = `
      <svg class="threadflow-copy-icon" viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
        <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2Zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H6ZM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1H2Z"/>
      </svg>
      Copy to ThreadFlow
    `;

    // Position button
    this.copyButton.style.left = `${position.x}px`;
    this.copyButton.style.top = `${position.y}px`;
    this.copyButton.style.transform = 'translateX(-50%)';

    // Add click handler
    this.copyButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleCopy();
    });

    // Add to DOM
    document.body.appendChild(this.copyButton);
  }

  private removeCopyButton(): void {
    if (this.copyButton) {
      this.copyButton.remove();
      this.copyButton = null;
    }
  }

  private async handleCopy(): Promise<void> {
    if (!this.currentSelection || !this.copyButton) {
      return;
    }

    try {
      // Sanitize text before sending
      const sanitizedText = DOMPurify.sanitize(this.currentSelection, {
        ALLOWED_TAGS: [],
        KEEP_CONTENT: true,
      });

      // Show loading state
      this.copyButton.classList.add('copying');
      this.copyButton.textContent = 'Copied!';

      // Send message to background script
      const response = await chrome.runtime.sendMessage({
        type: 'COPY_TEXT',
        payload: {
          text: sanitizedText,
          platform: this.platform,
          url: window.location.href,
          conversationId: this.getConversationId(),
        },
      });

      if (response.success) {
        logger.info('Text copied successfully', {
          length: sanitizedText.length,
          platform: this.platform,
        });

        // Keep "Copied!" state for a moment
        setTimeout(() => {
          this.removeCopyButton();
          this.currentSelection = '';
          window.getSelection()?.removeAllRanges();
        }, 1000);
      } else {
        throw new Error(response.error || 'Failed to copy text');
      }
    } catch (error) {
      logger.error('Failed to copy text', error);

      if (this.copyButton) {
        this.copyButton.textContent = 'Failed!';
        this.copyButton.style.backgroundColor = '#ef4444';
        setTimeout(() => this.removeCopyButton(), 2000);
      }
    }
  }

  /**
   * Extract conversation ID from URL
   * Platform-specific implementation
   */
  protected getConversationId(): string | undefined {
    // Try to extract from URL pathname
    const pathParts = window.location.pathname.split('/');
    const cIndex = pathParts.indexOf('c');
    if (cIndex !== -1 && pathParts[cIndex + 1]) {
      return pathParts[cIndex + 1];
    }
    return undefined;
  }

  /**
   * Cleanup method
   */
  destroy(): void {
    this.removeCopyButton();
    if (this.selectionTimeout) {
      clearTimeout(this.selectionTimeout);
    }
  }
}
