/**
 * Content script for ChatGPT
 * Handles text selection and copying on chat.openai.com and chatgpt.com
 */

import { TextSelector } from '@content/shared/text-selector';
import { logger } from '@utils/logger';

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
function init() {
  logger.info('ChatGPT content script loaded', { url: window.location.href });

  // Wait for page to be fully loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      new ChatGPTTextSelector();
    });
  } else {
    new ChatGPTTextSelector();
  }
}

init();
