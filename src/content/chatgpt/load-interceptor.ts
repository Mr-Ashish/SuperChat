/**
 * Load Interceptor - Injects interceptor.js into page context
 *
 * This runs in ISOLATED world and injects the interceptor.js into MAIN world
 * using a script tag. The interceptor.js must be listed as web_accessible_resource.
 *
 * IMPORTANT: This also sets up the auth event listener immediately (document_start)
 * to avoid missing the 'threadflow:interceptor-ready' event.
 */

// ============================================================================
// STEP 1: Set up auth event listener IMMEDIATELY
// ============================================================================

// Global storage for auth data (accessible by auth manager later)
(window as any).__threadflow_auth_data = null;
(window as any).__threadflow_interceptor_ready = false;

console.log('[ThreadFlow] Setting up early event listeners at document_start...');

// Listen for auth token
window.addEventListener('threadflow:auth', (event: Event) => {
  const customEvent = event as CustomEvent;
  const authData = customEvent.detail;

  console.log('[ThreadFlow] Auth token received (early listener)!', {
    hasToken: !!authData.accessToken,
    user: authData.user?.email || authData.user?.name,
    expires: authData.expires
  });

  (window as any).__threadflow_auth_data = authData;
});

// Listen for interceptor ready
window.addEventListener('threadflow:interceptor-ready', () => {
  console.log('[ThreadFlow] Interceptor ready event received!');
  (window as any).__threadflow_interceptor_ready = true;

  // Check current auth data state
  const currentAuthData = (window as any).__threadflow_auth_data;
  console.log('[ThreadFlow] Current auth data state:', {
    hasAuthData: !!currentAuthData,
    authData: currentAuthData
  });

  // If we don't have auth data yet, trigger manual fetch
  if (!currentAuthData) {
    console.log('[ThreadFlow] No auth data yet, triggering manual session fetch...');

    // Trigger the interceptor to fetch auth session from page context
    // The interceptor listens for this event and does the fetch in MAIN world
    window.dispatchEvent(new CustomEvent('threadflow:trigger-auth-fetch'));
    console.log('[ThreadFlow] Dispatched trigger-auth-fetch event to interceptor');
  } else {
    console.log('[ThreadFlow] Auth data already available, skipping manual fetch');
  }
});

console.log('[ThreadFlow] Early event listeners ready');

// ============================================================================
// STEP 2: Inject the interceptor script
// ============================================================================

function injectScript(scriptUrl: string): void {
  const script = document.createElement('script');
  script.setAttribute('src', scriptUrl);
  script.setAttribute('type', 'text/javascript');

  script.onload = function() {
    // Remove script tag after loading (cleanup)
    script.remove();
    console.log('[ThreadFlow] Interceptor script loaded and removed');
  };

  script.onerror = function() {
    console.error('[ThreadFlow] Failed to load interceptor script from:', scriptUrl);
  };

  // Inject at the very start of document
  (document.head || document.documentElement).prepend(script);
}

// Get the interceptor script URL from extension
const interceptorUrl = chrome.runtime.getURL('interceptor.js');

console.log('[ThreadFlow] Injecting interceptor from:', interceptorUrl);

// Inject the interceptor
injectScript(interceptorUrl);
