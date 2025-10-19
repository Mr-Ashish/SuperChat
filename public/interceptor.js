// ThreadFlow Fetch Interceptor
// Runs in MAIN world (page context) to intercept ChatGPT API calls

(function () {
  'use strict';

  console.log('[ThreadFlow Interceptor] Loading...');

  // Store original fetch function
  const originalFetch = window.fetch;

  // Override window.fetch to intercept ChatGPT API calls
  window.fetch = async function (...args) {
    const input = args[0];
    let url;

    if (input instanceof Request) {
      url = input.url;
    } else if (input instanceof URL) {
      url = input.href;
    } else {
      url = input;
    }

    // DEBUG: Log all fetch calls
    // console.log('[ThreadFlow Interceptor] Fetch call:', url);

    // Call original fetch
    const response = await originalFetch(...args);

    try {
      // Intercept authentication session
      if (url.includes('/api/auth/session')) {
        console.log('[ThreadFlow Interceptor] Detected auth session URL!', {
          url: url,
          status: response.status,
          ok: response.ok,
        });

        const clonedResponse = response.clone();

        clonedResponse
          .json()
          .then((data) => {
            console.log('[ThreadFlow Interceptor] Auth session intercepted', {
              user: data.user?.email || data.user?.name || 'Unknown',
              hasToken: !!data.accessToken,
              expires: data.expires,
              fullData: data,
            });

            // Dispatch event to ISOLATED world (content script)
            window.dispatchEvent(
              new CustomEvent('threadflow:auth', {
                detail: {
                  accessToken: data.accessToken,
                  user: data.user,
                  expires: data.expires,
                },
              })
            );
          })
          .catch((err) => {
            console.error(
              '[ThreadFlow Interceptor] Failed to parse auth response:',
              err
            );
          });
      }

      // Intercept conversation requests (optional - for monitoring)
      if (url.includes('/backend-api/conversation')) {
        console.log('[ThreadFlow Interceptor] Conversation request detected', {
          method: args[1]?.method || 'GET',
          url: url.substring(0, 100),
        });
      }
    } catch (error) {
      // Silently fail - don't break ChatGPT
      console.error(
        '[ThreadFlow Interceptor] Error during interception:',
        error
      );
    }

    // Always return unmodified response to ChatGPT
    return response;
  };

  console.log(
    '[ThreadFlow Interceptor] Fetch interceptor installed successfully'
  );

  // Listen for manual auth fetch trigger from content script
  window.addEventListener('threadflow:trigger-auth-fetch', () => {
    console.log(
      '[ThreadFlow Interceptor] Received trigger to fetch auth session'
    );

    fetch('/api/auth/session')
      .then((res) => {
        console.log(
          '[ThreadFlow Interceptor] Auth session response received:',
          res.status,
          res.ok
        );
        return res.json();
      })
      .then((data) => {
        console.log(
          '[ThreadFlow Interceptor] Manual auth session fetch completed',
          {
            hasToken: !!data.accessToken,
            user: data.user?.email || data.user?.name,
          }
        );
        // The interceptor will have already caught this in the fetch override above
      })
      .catch((err) => {
        console.error(
          '[ThreadFlow Interceptor] Auth session fetch failed:',
          err
        );
      });
  });

  // Notify content script that interceptor is ready
  window.dispatchEvent(new CustomEvent('threadflow:interceptor-ready'));
})();
