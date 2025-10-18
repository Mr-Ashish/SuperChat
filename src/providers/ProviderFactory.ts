/**
 * ProviderFactory - Detects platform and creates appropriate AI provider
 *
 * Key responsibilities:
 * 1. Detect which AI platform we're running on (ChatGPT or Gemini)
 * 2. Instantiate the correct provider implementation
 * 3. Validate platform support
 * 4. Handle provider initialization
 */

import { AIProvider, PlatformType, ProviderError, ProviderErrorType, ProviderConfig } from '../types';
import { ChatGPTProvider } from './ChatGPTProvider';
import { GeminiProvider } from './GeminiProvider';

/**
 * Platform detection result
 */
interface DetectionResult {
  /** Detected platform type */
  platform: PlatformType | null;

  /** Current URL */
  url: string;

  /** Whether platform is supported */
  isSupported: boolean;

  /** Detection confidence (0-1) */
  confidence: number;
}

/**
 * ProviderFactory class
 *
 * Factory pattern for creating AI providers based on current platform
 */
export class ProviderFactory {
  /**
   * Platform URL patterns for detection
   */
  private static readonly PLATFORM_PATTERNS = {
    chatgpt: [
      'chat.openai.com',
      'chatgpt.com',
    ],
    gemini: [
      'gemini.google.com',
      'bard.google.com', // Legacy URL
    ],
  } as const;

  /**
   * Detect current platform from URL
   *
   * @returns Detection result with platform info
   */
  static detect(): DetectionResult {
    const url = window.location.href;
    const hostname = window.location.hostname;

    // Check ChatGPT patterns
    for (const pattern of this.PLATFORM_PATTERNS.chatgpt) {
      if (hostname.includes(pattern)) {
        return {
          platform: 'chatgpt',
          url,
          isSupported: true,
          confidence: 1.0,
        };
      }
    }

    // Check Gemini patterns
    for (const pattern of this.PLATFORM_PATTERNS.gemini) {
      if (hostname.includes(pattern)) {
        return {
          platform: 'gemini',
          url,
          isSupported: true,
          confidence: 1.0,
        };
      }
    }

    // No match found
    return {
      platform: null,
      url,
      isSupported: false,
      confidence: 0,
    };
  }

  /**
   * Create provider for current platform
   *
   * @param config Optional provider configuration
   * @returns Initialized AI provider
   * @throws ProviderError if platform is unsupported
   */
  static async create(config?: ProviderConfig): Promise<AIProvider> {
    const detection = this.detect();

    if (!detection.isSupported || !detection.platform) {
      throw new ProviderError(
        ProviderErrorType.UNSUPPORTED_PLATFORM,
        `Unsupported platform. ThreadFlow only works on ChatGPT and Gemini. Current URL: ${detection.url}`
      );
    }

    // Create provider instance
    const provider = this.createInstance(detection.platform, config);

    // Initialize provider
    try {
      await provider.initialize();
      console.log(`[ProviderFactory] Initialized ${detection.platform} provider`);
      return provider;
    } catch (error) {
      throw new ProviderError(
        ProviderErrorType.INITIALIZATION_FAILED,
        `Failed to initialize ${detection.platform} provider`,
        error instanceof Error ? error : undefined
      );
    }
  }

  /**
   * Create provider for specific platform (useful for testing)
   *
   * @param platform Platform type
   * @param config Optional configuration
   * @returns Provider instance (not initialized)
   */
  static createInstance(platform: PlatformType, config?: ProviderConfig): AIProvider {
    switch (platform) {
      case 'chatgpt':
        return new ChatGPTProvider(config);

      case 'gemini':
        return new GeminiProvider(config);

      default:
        throw new ProviderError(
          ProviderErrorType.UNSUPPORTED_PLATFORM,
          `Unknown platform: ${platform}`
        );
    }
  }

  /**
   * Check if current platform is supported
   *
   * @returns True if platform is supported
   */
  static isSupported(): boolean {
    return this.detect().isSupported;
  }

  /**
   * Get current platform name
   *
   * @returns Platform name or null if unsupported
   */
  static getPlatform(): PlatformType | null {
    return this.detect().platform;
  }

  /**
   * Validate URL is from supported platform
   *
   * @param url URL to validate
   * @returns Platform type or null
   */
  static validateUrl(url: string): PlatformType | null {
    try {
      const urlObj = new URL(url);
      const hostname = urlObj.hostname;

      // Check ChatGPT
      if (this.PLATFORM_PATTERNS.chatgpt.some(pattern => hostname.includes(pattern))) {
        return 'chatgpt';
      }

      // Check Gemini
      if (this.PLATFORM_PATTERNS.gemini.some(pattern => hostname.includes(pattern))) {
        return 'gemini';
      }

      return null;
    } catch {
      return null;
    }
  }
}

export default ProviderFactory;
