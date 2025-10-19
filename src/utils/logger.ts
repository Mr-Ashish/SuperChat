/**
 * Logger utility for consistent logging across the extension
 * Only logs in development mode to avoid console clutter in production
 */

import { LogLevel } from '../types/index';

class Logger {
  private isDevelopment = import.meta.env.MODE === 'development';
  private prefix = '[ThreadFlow]';

  private formatMessage(
    level: keyof typeof LogLevel,
    message: string,
    data?: unknown
  ): string {
    console.log('formatMessage', level, message, data);
    const timestamp = new Date().toISOString();
    return `${this.prefix} [${timestamp}] [${level}] ${message}`;
  }

  private shouldLog(): boolean {
    // Always log for now during development
    // TODO: Change back to this.isDevelopment for production
    return true;
  }

  debug(message: string, data?: unknown): void {
    if (!this.shouldLog()) return;
    console.debug(this.formatMessage('DEBUG', message), data || '');
  }

  info(message: string, data?: unknown): void {
    if (!this.shouldLog()) return;
    console.info(this.formatMessage('INFO', message), data || '');
  }

  warn(message: string, data?: unknown): void {
    if (!this.shouldLog()) return;
    console.warn(this.formatMessage('WARN', message), data || '');
  }

  error(message: string, error?: unknown): void {
    if (!this.shouldLog()) return;
    console.error(this.formatMessage('ERROR', message), error || '');
  }

  /**
   * Always log errors in production too (for debugging user issues)
   */
  criticalError(message: string, error?: unknown): void {
    console.error(this.formatMessage('ERROR', message), error || '');
  }
}

// Export singleton instance
export const logger = new Logger();
