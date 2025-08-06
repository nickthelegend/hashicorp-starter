const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const OAuth = require('oauth-1.0a');

const app = express();
const port = 3001;

// Enable CORS for frontend
app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());

// Twitter API credentials
const TWITTER_API_KEY = '2mTp1MbgDZ9iyqK2CQ4j26OW1';
const TWITTER_API_SECRET = 'lXZXE6N8zTH94NpQR4c1MjLKw99r9pF1XfI2kCEmnSHiepvIIl';
const CALLBACK_URL = 'http://localhost:3001/auth/twitter/callback';

// OAuth 1.0a setup
const oauth = OAuth({
  consumer: {
    key: TWITTER_API_KEY,
    secret: TWITTER_API_SECRET,
  },
  signature_method: 'HMAC-SHA1',
  hash_function(base_string, key) {
    return crypto
      .createHmac('sha1', key)
      .update(base_string)
      .digest('base64');
  },
});

// Store for temporary tokens (in production, use Redis or database)
const tokenStore = new Map();

// Step 1: Get request token
app.post('/auth/twitter/request-token', async (req, res) => {
  try {
    const requestData = {
      url: 'https://api.twitter.com/oauth/request_token',
      method: 'POST',
      data: {
        oauth_callback: CALLBACK_URL,
      },
    };

    const authHeader = oauth.toHeader(oauth.authorize(requestData));

    const response = await fetch('https://api.twitter.com/oauth/request_token', {
      method: 'POST',
      headers: {
        'Authorization': authHeader.Authorization,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: 'oauth_callback=' + encodeURIComponent(CALLBACK_URL),
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      throw new Error(`Twitter API error: ${responseText}`);
    }

    const params = new URLSearchParams(responseText);
    const oauthToken = params.get('oauth_token');
    const oauthTokenSecret = params.get('oauth_token_secret');
    const oauthCallbackConfirmed = params.get('oauth_callback_confirmed');

    if (!oauthToken || !oauthTokenSecret || oauthCallbackConfirmed !== 'true') {
      throw new Error('Invalid response from Twitter');
    }

    // Store the token secret for later use
    tokenStore.set(oauthToken, oauthTokenSecret);

    res.json({
      oauth_token: oauthToken,
      authorize_url: `https://api.twitter.com/oauth/authorize?oauth_token=${oauthToken}`,
    });
  } catch (error) {
    console.error('Error getting request token:', error);
    res.status(500).json({ error: error.message });
  }
});

// Step 2: Handle callback and get access token
app.get('/auth/twitter/callback', async (req, res) => {
  try {
    const { oauth_token, oauth_verifier } = req.query;

    if (!oauth_token || !oauth_verifier) {
      throw new Error('Missing oauth_token or oauth_verifier');
    }

    const oauthTokenSecret = tokenStore.get(oauth_token);
    if (!oauthTokenSecret) {
      throw new Error('Invalid or expired oauth_token');
    }

    const requestData = {
      url: 'https://api.twitter.com/oauth/access_token',
      method: 'POST',
    };

    const token = {
      key: oauth_token,
      secret: oauthTokenSecret,
    };

    const authHeader = oauth.toHeader(oauth.authorize(requestData, token));

    const response = await fetch('https://api.twitter.com/oauth/access_token', {
      method: 'POST',
      headers: {
        'Authorization': authHeader.Authorization,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `oauth_verifier=${oauth_verifier}`,
    });

    const responseText = await response.text();
    
    if (!response.ok) {
      throw new Error(`Twitter API error: ${responseText}`);
    }

    const params = new URLSearchParams(responseText);
    const accessToken = params.get('oauth_token');
    const accessTokenSecret = params.get('oauth_token_secret');
    const userId = params.get('user_id');
    const screenName = params.get('screen_name');

    // Clean up temporary token
    tokenStore.delete(oauth_token);

    // Get user profile information
    const userInfo = await getUserInfo(accessToken, accessTokenSecret, userId);

    // Return success page with user data
    res.send(`
      <html>
        <head>
          <title>Twitter Login Success</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .success { color: green; }
            .user-info { background: #f5f5f5; padding: 20px; margin: 20px; border-radius: 8px; }
          </style>
        </head>
        <body>
          <h1 class="success">Twitter Login Successful!</h1>
          <div class="user-info">
            <h3>User Information:</h3>
            <p><strong>Name:</strong> ${userInfo.name}</p>
            <p><strong>Username:</strong> @${userInfo.username}</p>
            <p><strong>ID:</strong> ${userInfo.id}</p>
          </div>
          <p>You can close this window now.</p>
          <script>
            // Send user data to parent window
            if (window.opener) {
              window.opener.postMessage({
                type: 'TWITTER_LOGIN_SUCCESS',
                user: ${JSON.stringify(userInfo)}
              }, 'http://localhost:5173');
              window.close();
            }
          </script>
        </body>
      </html>
    `);
  } catch (error) {
    console.error('Error in callback:', error);
    res.send(`
      <html>
        <head>
          <title>Twitter Login Error</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .error { color: red; }
          </style>
        </head>
        <body>
          <h1 class="error">Twitter Login Failed</h1>
          <p>Error: ${error.message}</p>
          <p>You can close this window and try again.</p>
          <script>
            if (window.opener) {
              window.opener.postMessage({
                type: 'TWITTER_LOGIN_ERROR',
                error: '${error.message}'
              }, 'http://localhost:5173');
              window.close();
            }
          </script>
        </body>
      </html>
    `);
  }
});

// Helper function to get user information
async function getUserInfo(accessToken, accessTokenSecret, userId) {
  try {
    const requestData = {
      url: `https://api.twitter.com/2/users/${userId}?user.fields=name,username,profile_image_url,description,public_metrics`,
      method: 'GET',
    };

    const token = {
      key: accessToken,
      secret: accessTokenSecret,
    };

    const authHeader = oauth.toHeader(oauth.authorize(requestData, token));

    const response = await fetch(requestData.url, {
      method: 'GET',
      headers: {
        'Authorization': authHeader.Authorization,
      },
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(`Twitter API error: ${JSON.stringify(data)}`);
    }

    return {
      id: data.data.id,
      name: data.data.name,
      username: data.data.username,
      avatar: data.data.profile_image_url,
      description: data.data.description,
      followers: data.data.public_metrics?.followers_count || 0,
    };
  } catch (error) {
    console.error('Error getting user info:', error);
    // Return basic info if detailed fetch fails
    return {
      id: userId,
      name: 'Twitter User',
      username: 'twitter_user',
      avatar: null,
    };
  }
}

app.listen(port, () => {
  console.log(`Twitter OAuth server running at http://localhost:${port}`);
});