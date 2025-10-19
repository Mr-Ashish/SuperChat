/**
 * ThreadView - Message interface for viewing and sending messages in a thread
 *
 * Displays:
 * - Thread title and metadata
 * - Message history
 * - Input box for new messages
 * - Send button
 */

import { Thread, Message } from '../types';
import { logger } from '@utils/logger';

export interface ThreadViewOptions {
  onBack?: () => void;
  onSendMessage?: (content: string) => Promise<void>;
}

export class ThreadView {
  private container: HTMLElement;
  private thread: Thread | null = null;
  private options: ThreadViewOptions;
  private messageInput: HTMLTextAreaElement | null = null;
  private sendButton: HTMLButtonElement | null = null;
  private messagesContainer: HTMLElement | null = null;

  constructor(options: ThreadViewOptions = {}) {
    this.options = options;
    this.container = this.createContainer();
  }

  /**
   * Create the thread view container
   */
  private createContainer(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'threadflow-thread-view';
    container.style.cssText = `
      display: none;
      flex-direction: column;
      height: 100%;
      background: #fff;
    `;

    return container;
  }

  /**
   * Show thread view with messages
   */
  show(thread: Thread): void {
    this.thread = thread;
    this.container.style.display = 'flex';
    this.container.dataset.threadId = thread.id; // Store thread ID for later reference
    this.render();
  }

  /**
   * Hide thread view
   */
  hide(): void {
    this.container.style.display = 'none';
    this.thread = null;
  }

  /**
   * Check if view is visible
   */
  isVisible(): boolean {
    return this.container.style.display !== 'none';
  }

  /**
   * Render the thread view
   */
  private render(): void {
    if (!this.thread) return;

    this.container.innerHTML = '';

    // Header
    const header = this.createHeader();
    this.container.appendChild(header);

    // Messages container (scrollable)
    this.messagesContainer = this.createMessagesContainer();
    this.container.appendChild(this.messagesContainer);

    // Input area
    const inputArea = this.createInputArea();
    this.container.appendChild(inputArea);

    // Render messages
    this.renderMessages();
  }

  /**
   * Create header with back button and title
   */
  private createHeader(): HTMLElement {
    const header = document.createElement('div');
    header.style.cssText = `
      display: flex;
      align-items: center;
      padding: 16px;
      border-bottom: 1px solid #e5e7eb;
      background: #f9fafb;
    `;

    // Back button
    const backButton = document.createElement('button');
    backButton.textContent = '←';
    backButton.style.cssText = `
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      padding: 4px 8px;
      margin-right: 12px;
      color: #6b7280;
    `;
    backButton.onclick = () => {
      if (this.options.onBack) {
        this.options.onBack();
      }
    };

    // Title
    const title = document.createElement('div');
    title.style.cssText = `
      flex: 1;
      font-size: 14px;
      font-weight: 600;
      color: #111827;
    `;
    title.textContent = this.thread?.title || 'Sub-chat';

    // Message count
    const count = document.createElement('div');
    count.style.cssText = `
      font-size: 12px;
      color: #6b7280;
    `;
    count.textContent = `${this.thread?.messages.length || 0} messages`;

    header.appendChild(backButton);
    header.appendChild(title);
    header.appendChild(count);

    return header;
  }

  /**
   * Create scrollable messages container
   */
  private createMessagesContainer(): HTMLElement {
    const container = document.createElement('div');
    container.className = 'threadflow-messages';
    container.style.cssText = `
      flex: 1;
      overflow-y: auto;
      padding: 16px;
    `;

    return container;
  }

  /**
   * Render all messages
   */
  private renderMessages(): void {
    if (!this.messagesContainer || !this.thread) return;

    this.messagesContainer.innerHTML = '';

    if (this.thread.messages.length === 0) {
      const empty = document.createElement('div');
      empty.style.cssText = `
        text-align: center;
        color: #6b7280;
        padding: 32px;
        font-size: 14px;
      `;
      empty.textContent = 'No messages yet. Start the conversation!';
      this.messagesContainer.appendChild(empty);
      return;
    }

    this.thread.messages.forEach(message => {
      const messageEl = this.createMessageElement(message);
      this.messagesContainer!.appendChild(messageEl);
    });

    // Scroll to bottom
    this.messagesContainer.scrollTop = this.messagesContainer.scrollHeight;
  }

  /**
   * Create a single message element
   */
  private createMessageElement(message: Message): HTMLElement {
    const messageEl = document.createElement('div');
    messageEl.style.cssText = `
      margin-bottom: 16px;
      padding: 12px;
      border-radius: 8px;
      ${message.role === 'user'
        ? 'background: #eff6ff; margin-left: 20%;'
        : 'background: #f3f4f6; margin-right: 20%;'}
    `;

    // Role label
    const role = document.createElement('div');
    role.style.cssText = `
      font-size: 11px;
      font-weight: 600;
      text-transform: uppercase;
      color: ${message.role === 'user' ? '#3b82f6' : '#6b7280'};
      margin-bottom: 4px;
    `;
    role.textContent = message.role === 'user' ? 'You' : 'Assistant';

    // Content
    const content = document.createElement('div');
    content.style.cssText = `
      font-size: 14px;
      color: #111827;
      white-space: pre-wrap;
      word-break: break-word;
    `;
    content.textContent = message.content;

    messageEl.appendChild(role);
    messageEl.appendChild(content);

    return messageEl;
  }

  /**
   * Create input area
   */
  private createInputArea(): HTMLElement {
    const container = document.createElement('div');
    container.style.cssText = `
      padding: 16px;
      border-top: 1px solid #e5e7eb;
      background: #fff;
    `;

    // Textarea
    this.messageInput = document.createElement('textarea');
    this.messageInput.placeholder = 'Type your message...';
    this.messageInput.style.cssText = `
      width: 100%;
      min-height: 60px;
      padding: 12px;
      border: 1px solid #d1d5db;
      border-radius: 8px;
      font-size: 14px;
      font-family: system-ui, -apple-system, sans-serif;
      resize: vertical;
      margin-bottom: 8px;
    `;

    // Send button
    this.sendButton = document.createElement('button');
    this.sendButton.textContent = 'Send Message';
    this.sendButton.style.cssText = `
      width: 100%;
      padding: 10px;
      background: #3b82f6;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
    `;

    // Send on click
    this.sendButton.onclick = () => this.handleSend();

    // Send on Cmd/Ctrl+Enter
    this.messageInput.onkeydown = (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        this.handleSend();
      }
    };

    container.appendChild(this.messageInput);
    container.appendChild(this.sendButton);

    return container;
  }

  /**
   * Handle send message
   */
  private async handleSend(): Promise<void> {
    if (!this.messageInput || !this.sendButton) return;

    const content = this.messageInput.value.trim();
    if (!content) return;

    // Disable input while sending
    this.messageInput.disabled = true;
    this.sendButton.disabled = true;
    this.sendButton.textContent = 'Sending...';

    try {
      // Call callback
      if (this.options.onSendMessage) {
        await this.options.onSendMessage(content);
      }

      // Clear input
      this.messageInput.value = '';

      // Re-render messages (new message should be added by callback)
      this.renderMessages();

      logger.info('Message sent successfully');

    } catch (error) {
      logger.error('Failed to send message', error);
      alert('Failed to send message. Please try again.');

    } finally {
      // Re-enable input
      this.messageInput.disabled = false;
      this.sendButton.disabled = false;
      this.sendButton.textContent = 'Send Message';
      this.messageInput.focus();
    }
  }

  /**
   * Add a new message to the view (for real-time updates)
   */
  addMessage(message: Message): void {
    if (!this.thread) return;

    // Add to thread
    this.thread.messages.push(message);

    // Re-render
    this.renderMessages();
  }

  /**
   * Get the container element
   */
  getElement(): HTMLElement {
    return this.container;
  }

  /**
   * Cleanup
   */
  destroy(): void {
    this.container.remove();
  }
}
