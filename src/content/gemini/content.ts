/**
 * Content script for Gemini
 * Handles text selection and copying on gemini.google.com
 * Now with ThreadFlow multi-threaded conversation support!
 */

import { TextSelector } from '@content/shared/text-selector';
import { logger } from '@utils/logger';
import { ContentScript } from '../ContentScript';

class GeminiTextSelector extends TextSelector {
  constructor() {
    super('gemini');
  }

  /**
   * Gemini-specific check for AI responses
   */
  protected override isInAIResponse(element: HTMLElement): boolean {
    // Gemini uses different class names for AI responses
    // Common selectors: .model-response, .model-response-text, .conversation-turn
    return (
      element.closest('.model-response') !== null ||
      element.closest('.model-response-text') !== null ||
      element.closest('[data-test-id="model-response"]') !== null
    );
  }

  /**
   * Gemini-specific conversation ID extraction
   */
  protected override getConversationId(): string | undefined {
    // Gemini URLs: https://gemini.google.com/app/{conversationId}
    // or https://gemini.google.com/chat/{conversationId}
    const pathParts = window.location.pathname.split('/');

    // Look for 'app' or 'chat' in path
    const appIndex = pathParts.indexOf('app');
    if (appIndex !== -1 && pathParts[appIndex + 1]) {
      return pathParts[appIndex + 1];
    }

    const chatIndex = pathParts.indexOf('chat');
    if (chatIndex !== -1 && pathParts[chatIndex + 1]) {
      return pathParts[chatIndex + 1];
    }

    return undefined;
  }
}

// Initialize when DOM is ready
async function init() {
  logger.info('Gemini content script loaded', { url: window.location.href });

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
  // new GeminiTextSelector();

  // Initialize ThreadFlow
  try {
    const threadFlow = new ContentScript({
      debug: true, // Enable debug logging
      autoOpenSidebar: false, // Don't auto-open
    });

    await threadFlow.initialize();
    logger.info('ThreadFlow initialized for Gemini');
  } catch (error) {
    logger.error('Failed to initialize ThreadFlow', error);
  }
}

init();
