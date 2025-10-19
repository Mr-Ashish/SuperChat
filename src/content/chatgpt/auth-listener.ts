/**
 * Auth Event Listener
 *
 * This sets up the auth token listener IMMEDIATELY when the content script loads,
 * before any other initialization. This ensures we don't miss the auth event.
 *
 * IMPORTANT: This must run before ChatGPTProvider initializes!
 */

// Global storage for auth data (accessible by auth manager)
(window as any).__threadflow_auth_data = null;

console.log('[ThreadFlow Auth Listener] Setting up auth event listener...');

// Listen for auth token from interceptor
window.addEventListener('threadflow:auth', (event: Event) => {
  const customEvent = event as CustomEvent;
  const authData = customEvent.detail;

  console.log('[ThreadFlow Auth Listener] Auth token received!', {
    hasToken: !!authData.accessToken,
    user: authData.user?.email || authData.user?.name,
    expires: authData.expires
  });

  // Store globally so auth manager can access it
  (window as any).__threadflow_auth_data = authData;
});

console.log('[ThreadFlow Auth Listener] Auth listener ready');
