const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 10000;

app.use(express.json());

// 1. Home route (Fixes "Cannot GET /" error)
app.get('/', (req, res) => {
  res.send(`
    <div style="font-family: sans-serif; text-align: center; margin-top: 50px;">
      <h2>Pinterest API Integration Server is Live!</h2>
      <p>The server is running successfully.</p>
      <a href="/auth/pinterest" style="display: inline-block; padding: 10px 20px; background: #E60023; color: #fff; text-decoration: none; border-radius: 5px; font-weight: bold;">
        Connect with Pinterest
      </a>
    </div>
  `);
});

// 2. Health check route (Useful for Render)
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'Server is healthy' });
});

// 3. Pinterest Authorization route
app.get('/auth/pinterest', (req, res) => {
  const clientId = process.env.PINTEREST_CLIENT_ID;
  const redirectUri = process.env.REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return res.status(500).send('Error: PINTEREST_CLIENT_ID or REDIRECT_URI is not set in Render Environment Variables.');
  }

  const scope = 'boards:read,pins:read,pins:write';
  const authUrl = `https://www.pinterest.com/oauth/?response_type=code&redirect_uri=${encodeURIComponent(redirectUri)}&client_id=${clientId}&scope=${scope}`;

  res.redirect(authUrl);
});

// 4. Pinterest Callback route (Exchanges code for access token)
app.get('/auth/pinterest/callback', async (req, res) => {
  const { code, error } = req.query;

  if (error) {
    return res.status(400).send(`Pinterest Authorization Error: ${error}`);
  }

  if (!code) {
    return res.status(400).send('Error: Authorization code not received.');
  }

  try {
    const clientId = process.env.PINTEREST_CLIENT_ID;
    const clientSecret = process.env.PINTEREST_CLIENT_SECRET;
    const redirectUri = process.env.REDIRECT_URI;

    // Prepare Basic Auth header
    const authHeader = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    // Exchange authorization code for Access Token
    const tokenResponse = await axios.post(
      'https://api.pinterest.com/v5/oauth/token',
      new URLSearchParams({
        grant_type: 'authorization_code',
        code: code,
        redirect_uri: redirectUri,
      }).toString(),
      {
        headers: {
          'Authorization': `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const { access_token, refresh_token, expires_in } = tokenResponse.data;

    res.send(`
      <div style="font-family: sans-serif; padding: 20px;">
        <h3 style="color: green;">Pinterest connected successfully!</h3>
        <p><strong>Expires In:</strong> ${expires_in} seconds</p>
        <p>Your Access Token has been generated (copy and save it securely):</p>
        <textarea rows="4" style="width: 100%;">${access_token}</textarea>
      </div>
    `);
  } catch (err) {
    console.error('Token Exchange Error:', err.response?.data || err.message);
    res.status(500).json({
      error: 'Failed to retrieve access token',
      details: err.response?.data || err.message,
    });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});