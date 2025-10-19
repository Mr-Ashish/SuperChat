/**
 * ChatGPT Authentication Manager
 *
 * Receives auth tokens from the MAIN world interceptor and manages them.
 * Provides tokens to API calls in the ISOLATED world (content script).
 */

import { logger } from '@utils/logger';
import type { AuthSessionData } from './types';

interface StoredAuthData {
  accessToken: string;
  expires: string;
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

class ChatGPTAuthManager {
  private accessToken: string | null = null;
  private tokenExpiry: Date | null = null;
  private user: AuthSessionData['user'] | null = null;
  private isReady = false;
  private readyPromise: Promise<void>;
  private readyResolve?: () => void;

  constructor() {
    // Create ready promise
    this.readyPromise = new Promise((resolve) => {
      this.readyResolve = resolve;
    });

    this.initialize();
  }

  /**
   * Initialize auth manager
   */
  private initialize(): void {
    logger.info('Initializing ChatGPT auth manager...');

    // Check if auth data is already available from early listener
    // (set up in load-interceptor.ts at document_start)
    const globalAuthData = (window as any).__threadflow_auth_data;
    if (globalAuthData) {
      logger.info('Found existing auth data from early listener');
      this.handleAuthReceived(globalAuthData);
    }

    // Listen for auth tokens from MAIN world interceptor
    // (in case auth happens after initialization)
    window.addEventListener('threadflow:auth', (event: Event) => {
      const customEvent = event as CustomEvent<StoredAuthData>;
      this.handleAuthReceived(customEvent.detail);
    });

    logger.info('Auth manager initialized, waiting for auth session...');
  }

  /**
   * Handle auth data received from interceptor
   */
  private handleAuthReceived(data: StoredAuthData): void {
    const { accessToken, user, expires } = data;

    logger.info('Received auth token from interceptor', {
      userEmail: user?.email,
      userName: user?.name,
      expiresAt: expires
    });

    this.accessToken = accessToken;
    this.user = user || null;

    if (expires) {
      this.tokenExpiry = new Date(expires);
    }

    // Mark as ready
    if (!this.isReady) {
      this.isReady = true;
      if (this.readyResolve) {
        this.readyResolve();
      }
    }
  }

  /**
   * Wait for auth manager to be ready (token received)
   */
  async waitUntilReady(): Promise<void> {
    return this.readyPromise;
  }

  /**
   * Get current access token
   * @throws Error if no token available
   */
  getAccessToken(): string {
    if (!this.accessToken) {
      throw new Error(
        'No ChatGPT access token available. Please refresh the page to authenticate.'
      );
    }

    if (this.isTokenExpired()) {
      throw new Error(
        'ChatGPT access token has expired. Please refresh the page to re-authenticate.'
      );
    }

    return this.accessToken;
  }

  /**
   * Check if we have a valid token
   */
  hasValidToken(): boolean {
    return !!this.accessToken && !this.isTokenExpired();
  }

  /**
   * Check if token is expired
   */
  private isTokenExpired(): boolean {
    if (!this.tokenExpiry) {
      return false; // No expiry = assume valid
    }

    return this.tokenExpiry < new Date();
  }

  /**
   * Get user information
   */
  getUser(): AuthSessionData['user'] | null {
    return this.user;
  }

  /**
   * Get token expiry date
   */
  getTokenExpiry(): Date | null {
    return this.tokenExpiry;
  }

  /**
   * Check if auth manager is ready
   */
  isAuthReady(): boolean {
    return this.isReady;
  }
}

// Singleton instance
export const authManager = new ChatGPTAuthManager();
