/**
 * Popup UI Logic
 * Displays and manages copied text snippets
 */

import type { CopiedText, CopiedTextsData } from '../types/index';
import { MessageType } from '../types/index';

// DOM Elements
const loading = document.getElementById('loading')!;
const emptyState = document.getElementById('emptyState')!;
const itemsList = document.getElementById('itemsList')!;
const totalCount = document.getElementById('totalCount')!;
const storageUsed = document.getElementById('storageUsed')!;
const clearAllBtn = document.getElementById('clearAllBtn')!;

// State
let copiedTexts: CopiedText[] = [];

/**
 * Initialize popup
 */
async function init() {
  console.log('[ThreadFlow] Popup initialized');

  // Load data
  await loadCopiedTexts();

  // Set up event listeners
  clearAllBtn.addEventListener('click', handleClearAll);

  // Listen for storage changes
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.copied_texts) {
      loadCopiedTexts();
    }
  });
}

/**
 * Load copied texts from storage
 */
async function loadCopiedTexts() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.GET_COPIED_TEXTS,
    });

    if (response.success) {
      const data: CopiedTextsData = response.data;
      copiedTexts = data.items;
      renderItems();
      updateStats();
    } else {
      showError('Failed to load copied texts');
    }
  } catch (error) {
    console.error('[ThreadFlow] Error loading texts:', error);
    showError('Failed to load copied texts');
  } finally {
    hideLoading();
  }
}

/**
 * Render items list
 */
function renderItems() {
  if (copiedTexts.length === 0) {
    showEmptyState();
    return;
  }

  hideEmptyState();

  // Clear existing items
  itemsList.innerHTML = '';

  // Sort by timestamp (newest first)
  const sortedItems = [...copiedTexts].sort(
    (a, b) => b.timestamp - a.timestamp
  );

  // Render each item
  sortedItems.forEach((item) => {
    const card = createItemCard(item);
    itemsList.appendChild(card);
  });

  itemsList.style.display = 'flex';
}

/**
 * Create item card element
 */
function createItemCard(item: CopiedText): HTMLElement {
  const card = document.createElement('div');
  card.className = `item-card ${item.platform}`;
  card.dataset.id = item.id;

  // Format timestamp
  const timeAgo = formatTimeAgo(item.timestamp);

  card.innerHTML = `
    <div class="item-header">
      <span class="item-platform">${
        item.platform === 'chatgpt' ? 'ChatGPT' : 'Gemini'
      }</span>
      <div class="item-actions">
        <button class="item-action-btn copy" title="Copy to clipboard">
          <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
            <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V2Zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H6ZM2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h1v1a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1v1H2Z"/>
          </svg>
        </button>
        <button class="item-action-btn delete" title="Delete">
          <svg viewBox="0 0 16 16" xmlns="http://www.w3.org/2000/svg">
            <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5Zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5Zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6Z"/>
            <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1ZM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118ZM2.5 3h11V2h-11v1Z"/>
          </svg>
        </button>
      </div>
    </div>
    <div class="item-text" title="${escapeHtml(item.text)}">
      ${escapeHtml(item.text)}
    </div>
    <div class="item-footer">
      <span class="item-time">${timeAgo}</span>
      <span class="item-char-count">${item.characterCount} chars</span>
    </div>
  `;

  // Add event listeners
  const copyBtn = card.querySelector('.copy') as HTMLButtonElement;
  const deleteBtn = card.querySelector('.delete') as HTMLButtonElement;

  copyBtn.addEventListener('click', () => handleCopy(item));
  deleteBtn.addEventListener('click', () => handleDelete(item.id));

  // Expand text on click
  const textElement = card.querySelector('.item-text') as HTMLElement;
  textElement.addEventListener('click', () => {
    textElement.classList.toggle('expanded');
  });

  return card;
}

/**
 * Handle copy to clipboard
 */
async function handleCopy(item: CopiedText) {
  try {
    await navigator.clipboard.writeText(item.text);
    showSuccess('Copied to clipboard!');
  } catch (error) {
    console.error('[ThreadFlow] Copy failed:', error);
    showError('Failed to copy to clipboard');
  }
}

/**
 * Handle delete item
 */
async function handleDelete(id: string) {
  if (!confirm('Delete this copied text?')) {
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.DELETE_TEXT,
      payload: { id },
    });

    if (response.success) {
      showSuccess('Text deleted');
      await loadCopiedTexts();
    } else {
      showError('Failed to delete text');
    }
  } catch (error) {
    console.error('[ThreadFlow] Delete failed:', error);
    showError('Failed to delete text');
  }
}

/**
 * Handle clear all
 */
async function handleClearAll() {
  if (!confirm('Delete all copied texts? This cannot be undone.')) {
    return;
  }

  try {
    const response = await chrome.runtime.sendMessage({
      type: MessageType.CLEAR_ALL,
    });

    if (response.success) {
      showSuccess('All texts cleared');
      await loadCopiedTexts();
    } else {
      showError('Failed to clear texts');
    }
  } catch (error) {
    console.error('[ThreadFlow] Clear all failed:', error);
    showError('Failed to clear texts');
  }
}

/**
 * Update stats display
 */
async function updateStats() {
  totalCount.textContent = copiedTexts.length.toString();

  try {
    const bytesUsed = await chrome.storage.local.getBytesInUse(null);
    const kbUsed = (bytesUsed / 1024).toFixed(1);
    storageUsed.textContent = `${kbUsed} KB`;
  } catch (error) {
    console.error('[ThreadFlow] Failed to get storage usage:', error);
  }
}

/**
 * UI state helpers
 */
function showEmptyState() {
  loading.style.display = 'none';
  emptyState.style.display = 'flex';
  itemsList.style.display = 'none';
}

function hideEmptyState() {
  emptyState.style.display = 'none';
}

function hideLoading() {
  loading.style.display = 'none';
}

function showSuccess(message: string) {
  // Simple toast notification (you can enhance this)
  console.log('[ThreadFlow] Success:', message);
}

function showError(message: string) {
  // Simple error notification (you can enhance this)
  console.error('[ThreadFlow] Error:', message);
}

/**
 * Utility: Format timestamp as "time ago"
 */
function formatTimeAgo(timestamp: number): string {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;

  // Format as date for older items
  return new Date(timestamp).toLocaleDateString();
}

/**
 * Utility: Escape HTML to prevent XSS
 */
function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize on load
init();
