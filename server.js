const express = require('express');
const fetch = require('node-fetch');
const app = express();
const port = 3000;

app.use(express.json());

// CORS Middleware to allow requests from the frontend
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all origins for simplicity
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }
    next();
});

app.post('/api/news', async (req, res) => {
    const { apiUrl, apiKey } = req.body;

    if (!apiUrl || !apiKey) {
        return res.status(400).json({ error: 'Missing apiUrl or apiKey' });
    }

    try {
        const response = await fetch(apiUrl, {
            headers: {
                'X-Api-Key': apiKey // Use the correct header for NewsAPI
            }
        });

        const data = await response.json();
        res.status(response.status).json(data); // Forward the status and data

    } catch (error) {
        console.error('Error proxying to NewsAPI:', error);
        res.status(500).json({ error: 'Failed to fetch news from proxy' });
    }
});

app.listen(port, () => {
    console.log(`Proxy server listening at http://localhost:${port}`);
});
