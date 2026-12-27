require('dotenv').config();
const express = require('express');
const axios = require('axios');

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 10000;
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REDIRECT_URI = process.env.REDIRECT_URI;

// Step 1: Redirect to Pinterest for Auth
app.get('/auth/pinterest', (req, res) => {
    const scope = 'boards:read,pins:read,pins:write';
    const authUrl = `https://www.pinterest.com/oauth/?client_id=${CLIENT_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&response_type=code&scope=${scope}`;
    res.redirect(authUrl);
});

// Step 2: Handle Callback and get Access Token
app.get('/auth/pinterest/callback', async (req, res) => {
    const { code } = req.query;
    if (!code) {
        return res.status(400).send('Authorization code missing');
    }

    try {
        const auth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
        const tokenResponse = await axios.post('https://api.pinterest.com/v5/oauth/token', 
            `grant_type=authorization_code&code=${code}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}`,
            {
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            }
        );

        res.json(tokenResponse.data);
    } catch (error) {
        res.status(500).send(error.response ? error.response.data : error.message);
    }
});

// Step 3: Refresh Access Token
app.post('/auth/refresh', async (req, res) => {
    const { refresh_token } = req.body;
    try {
        const auth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
        const response = await axios.post('https://api.pinterest.com/v5/oauth/token',
            `grant_type=refresh_token&refresh_token=${refresh_token}`,
            {
                headers: {
                    'Authorization': `Basic ${auth}`,
                    'Content-Type': 'application/x-www-form-urlencoded'
                }
            }
        );
        res.json(response.data);
    } catch (error) {
        res.status(500).send(error.response ? error.response.data : error.message);
    }
});

// Step 4: Get User Boards
app.get('/boards', async (req, res) => {
    const { access_token } = req.headers;
    try {
        const response = await axios.get('https://api.pinterest.com/v5/boards', {
            headers: { 'Authorization': `Bearer ${access_token}` }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).send(error.response ? error.response.data : error.message);
    }
});

// Step 5: Create a Pin
app.post('/pins', async (req, res) => {
    const { access_token } = req.headers;
    const { board_id, title, description, alt_text, link, media_url } = req.body;

    try {
        const response = await axios.post('https://api.pinterest.com/v5/pins', {
            board_id,
            title,
            description,
            alt_text,
            link,
            media_source: {
                source_type: 'image_url',
                url: media_url
            }
        }, {
            headers: {
                'Authorization': `Bearer ${access_token}`,
                'Content-Type': 'application/json'
            }
        });
        res.json(response.data);
    } catch (error) {
        res.status(500).send(error.response ? error.response.data : error.message);
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});