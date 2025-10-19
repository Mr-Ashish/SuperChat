/**
 * ChatGPT Fetch Interceptor
 *
 * Runs in MAIN world to intercept ChatGPT's network requests.
 * Extracts authentication tokens and dispatches them to the ISOLATED world.
 *
 * IMPORTANT: This script runs in the page's context (MAIN world), so:
 * - Can access window.fetch and page variables
 * - CANNOT use chrome.* APIs
 * - Must communicate via CustomEvents
 */

(function() {
  'use strict';

  console.log('[ThreadFlow Interceptor] Loading...');

  // Store original fetch function
  const originalFetch = window.fetch;

  /**
   * Override window.fetch to intercept ChatGPT API calls
   */
  window.fetch = async function(...args: Parameters<typeof fetch>): Promise<Response> {
    const [resource, config] = args;
    const url = typeof resource === 'string'
      ? resource
      : resource instanceof Request
        ? resource.url
        : resource.toString();

    // Call original fetch
    const response = await originalFetch(...args);

    try {
      // Intercept authentication session
      if (url.includes('/api/auth/session')) {
        const clonedResponse = response.clone();

        clonedResponse.json().then((data) => {
          console.log('[ThreadFlow Interceptor] Auth session intercepted', {
            user: data.user?.email || data.user?.name || 'Unknown',
            hasToken: !!data.accessToken,
            expires: data.expires
          });

          // Dispatch event to ISOLATED world (content script)
          window.dispatchEvent(new CustomEvent('threadflow:auth', {
            detail: {
              accessToken: data.accessToken,
              user: data.user,
              expires: data.expires
            }
          }));
        }).catch(err => {
          console.error('[ThreadFlow Interceptor] Failed to parse auth response:', err);
        });
      }

      // Intercept conversation requests (optional - for monitoring)
      if (url.includes('/backend-api/conversation')) {
        console.log('[ThreadFlow Interceptor] Conversation request detected', {
          method: config?.method || 'GET',
          url: url.substring(0, 100) // Truncate long URLs
        });

        // We could monitor responses here if needed
        // const clonedResponse = response.clone();
        // clonedResponse.text().then(data => { ... });
      }

    } catch (error) {
      // Silently fail - don't break ChatGPT
      console.error('[ThreadFlow Interceptor] Error during interception:', error);
    }

    // Always return unmodified response to ChatGPT
    return response;
  };

  console.log('[ThreadFlow Interceptor] Fetch interceptor installed successfully');

  // Notify content script that interceptor is ready
  window.dispatchEvent(new CustomEvent('threadflow:interceptor-ready'));

})();
