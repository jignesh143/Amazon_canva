// npm install express dotenv
// Node.js 18+ જરૂરી છે (built-in fetch અને crypto નો ઉપયોગ)
// .env ફાઇલમાં PINTEREST_APP_ID, PINTEREST_APP_SECRET, REDIRECT_URI, PORT સેટ કરો

require('dotenv').config();
const express = require('express');
const crypto = require('crypto');

const app = express();
app.use(express.json());

const {
  PINTEREST_APP_ID,
  PINTEREST_APP_SECRET,
  REDIRECT_URI = 'http://localhost:3000/auth/pinterest/callback',
  PORT = 3000,
} = process.env;

const PINTEREST_AUTH_URL = 'https://www.pinterest.com/oauth/';
const PINTEREST_API_BASE = 'https://api.pinterest.com/v5';
const SCOPES = 'boards:read,boards:write,pins:read,pins:write';

// ડેમો માટે ઇન-મેમરી સ્ટોરેજ (પ્રોડક્શનમાં ડેટાબેઝ વાપરો)
const pendingStates = new Set();
let tokenStore = {
  access_token: null,
  refresh_token: null,
  expires_at: null,
};

function getBasicAuthHeader() {
  const credentials = Buffer.from(
    `${PINTEREST_APP_ID}:${PINTEREST_APP_SECRET}`
  ).toString('base64');
  return `Basic ${credentials}`;
}

// 1. OAuth 2.0 ઓથેન્ટિકેશન શરૂ કરો
app.get('/auth/pinterest', (req, res) =&gt; {
  if (!PINTEREST_APP_ID || !PINTEREST_APP_SECRET) {
    return res.status(500).json({ error: 'PINTEREST_APP_ID અથવા PINTEREST_APP_SECRET સેટ નથી.' });
  }

  const state = crypto.randomBytes(16).toString('hex');
  pendingStates.add(state);

  const params = new URLSearchParams({
    client_id: PINTEREST_APP_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'code',
    scope: SCOPES,
    state,
  });

  res.redirect(`${PINTEREST_AUTH_URL}?${params.toString()}`);
});

// 2. OAuth Callback: authorization code ને access_token માં બદલો
app.get('/auth/pinterest/callback', async (req, res) =&gt; {
  try {
    const { code, state, error, error_description } = req.query;

    if (error) {
      return res.status(400).json({ error, error_description });
    }
    if (!state || !pendingStates.has(state)) {
      return res.status(400).json({ error: 'અમાન્ય state (CSRF check નિષ્ફળ).' });
    }
    pendingStates.delete(state);

    if (!code) {
      return res.status(400).json({ error: 'Authorization code મળ્યો નથી.' });
    }

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: String(code),
      redirect_uri: REDIRECT_URI,
      // નોંધ: જો તમારી એપ 25 સપ્ટેમ્બર 2025 પહેલાં બની હોય, તો નીચેની લાઇન uncomment કરો:
      // continuous_refresh: 'true',
    });

    const response = await fetch(`${PINTEREST_API_BASE}/oauth/token`, {
      method: 'POST',
      headers: {
        Authorization: getBasicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    tokenStore = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: Date.now() + (data.expires_in || 0) * 1000,
    };

    res.json({
      message: 'Pinterest OAuth સફળ રહ્યું!',
      scope: data.scope,
      expires_in: data.expires_in,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Access Token રિફ્રેશ કરો
app.post('/auth/refresh', async (req, res) =&gt; {
  try {
    const refreshToken = req.body.refresh_token || tokenStore.refresh_token;
    if (!refreshToken) {
      return res.status(400).json({ error: 'refresh_token ઉપલબ્ધ નથી.' });
    }

    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    });

    const response = await fetch(`${PINTEREST_API_BASE}/oauth/token`, {
      method: 'POST',
      headers: {
        Authorization: getBasicAuthHeader(),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    tokenStore = {
      access_token: data.access_token,
      refresh_token: data.refresh_token || refreshToken,
      expires_at: Date.now() + (data.expires_in || 0) * 1000,
    };

    res.json({
      message: 'Token સફળતાપૂર્વક રિફ્રેશ થયું.',
      expires_in: data.expires_in,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. યુઝરના Boards મેળવો (board_id શોધવા માટે)
app.get('/boards', async (req, res) =&gt; {
  try {
    const token = tokenStore.access_token;
    if (!token) {
      return res.status(401).json({ error: 'પહેલા /auth/pinterest પર જઈને ઓથેન્ટિકેટ કરો.' });
    }

    const response = await fetch(`${PINTEREST_API_BASE}/boards`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. નવો Pin પબ્લિશ કરો
app.post('/pins', async (req, res) app.gt; {
  try {
    const token = tokenStore.access_token;
    if (!token) {
      return res.status(401).json({ error: 'પહેલા /auth/pinterest પર જઈને ઓથેન્ટિકેટ કરો.' });
    }

    const { board_id, title, description, link, image_url } = req.body;
    if (!board_id || !image_url) {
      return res.status(400).json({ error: 'board_id અને image_url ફરજિયાત છે.' });
    }

    const payload = {
      board_id,
      title: title || '',
      description: description || '',
      link: link || undefined,
      media_source: {
        source_type: 'image_url',
        url: image_url,
        is_standard: true,
      },
    };

    const response = await fetch(`${PINTEREST_API_BASE}/pins`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json(data);
    }

    res.status(201).json({
      message: 'Pin સફળતાપૂર્વક પબ્લિશ થયો!',
      pin: data,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () =&gt; {
  console.log(`Server http://localhost:${PORT} પર ચાલી રહ્યું છે`);
  console.log(`OAuth શરૂ કરવા માટે ખોલો: http://localhost:${PORT}/auth/pinterest`);
});
