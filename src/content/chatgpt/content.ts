/**
 * Content script for ChatGPT
 * Handles text selection and copying on chat.openai.com and chatgpt.com
 * Now with ThreadFlow multi-threaded conversation support!
 */

// FIRST LINE - TEST IF SCRIPT LOADS
console.log('🚀 THREADFLOW CONTENT SCRIPT LOADED - TOP OF FILE');

// Note: Auth listener is set up in load-interceptor.ts (runs at document_start)
// This ensures we don't miss the interceptor-ready event

import { TextSelector } from '@content/shared/text-selector';
import { logger } from '@utils/logger';
import { ContentScript } from '../ContentScript';

class ChatGPTTextSelector extends TextSelector {
  constructor() {
    super('chatgpt');
  }

  /**
   * ChatGPT-specific check for AI responses
   */
  protected override isInAIResponse(element: HTMLElement): boolean {
    // ChatGPT uses data-message-author-role="assistant" for AI responses
    return element.closest('[data-message-author-role="assistant"]') !== null;
  }

  /**
   * ChatGPT-specific conversation ID extraction
   */
  protected override getConversationId(): string | undefined {
    // ChatGPT URLs: https://chat.openai.com/c/{conversationId}
    // or https://chatgpt.com/c/{conversationId}
    const pathParts = window.location.pathname.split('/');
    const cIndex = pathParts.indexOf('c');

    if (cIndex !== -1 && pathParts[cIndex + 1]) {
      return pathParts[cIndex + 1];
    }

    return undefined;
  }
}

// Initialize when DOM is ready
async function init() {
  logger.info('ChatGPT content script loaded', { url: window.location.href });

  // Wait for page to be fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAll);
  } else {
    await initializeAll();
  }
}

async function initializeAll() {
  // DISABLED: Legacy text selector conflicts with new HighlightManager
  // The new ThreadFlow HighlightManager provides better UX for sub-chat creation
  // new ChatGPTTextSelector();

  // Initialize ThreadFlow
  try {
    const threadFlow = new ContentScript({
      debug: true, // Enable debug logging
      autoOpenSidebar: false, // Don't auto-open
    });

    await threadFlow.initialize();
    logger.info('ThreadFlow initialized for ChatGPT');
  } catch (error) {
    logger.error('Failed to initialize ThreadFlow', error);
  }
}

init();
