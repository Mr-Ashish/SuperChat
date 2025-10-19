// Paste this in the ChatGPT console to test if auth token is available

// Check if interceptor is installed
console.log('Testing auth...');

// Try to manually fetch auth session
fetch('https://chat.openai.com/api/auth/session')
  .then(r => r.json())
  .then(data => {
    console.log('Auth data:', {
      hasToken: !!data.accessToken,
      user: data.user?.email,
      expires: data.expires
    });
    if (data.accessToken) {
      console.log('✅ Access token available!');
    } else {
      console.log('❌ No access token in response');
    }
  })
  .catch(err => console.error('Auth fetch failed:', err));
