const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 8080;

app.use(express.json());
app.use(express.static(__dirname));

// CORS
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    next();
});

// Firestore Admin
const admin = require('firebase-admin');
if (!admin.apps.length) {
    admin.initializeApp({ projectId: 'product-345fd' });
}
const db = admin.firestore();

// API 설정 서빙
app.get('/api/settings', async (req, res) => {
    try {
        const doc = await db.collection('settings').doc('global_config').get();
        res.json(doc.exists ? doc.data() : {});
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// 뉴스 목록 조회 API (worker.js의 기능을 로컬 서버에 통합)
app.get('/api/articles', async (req, res) => {
    try {
        const snapshot = await db.collection('articles').orderBy('timestamp', 'desc').limit(20).get();
        const articles = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        res.json(articles);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// 외부 API 프록시
app.post('/api/news', async (req, res) => {
    try {
        const response = await fetch(req.body.apiUrl);
        const data = await response.json();
        res.json(data);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// AI 기사 생성 (가장 호환성이 높은 gemini-pro 모델 사용)
app.post('/api/generate', async (req, res) => {
    const { prompt, apiKey, engine } = req.body;
    console.log(`[AI Request] Engine: ${engine} (Legacy Mode)`);

    try {
        if (engine === 'gemini') {
            // v1 API + gemini-pro (가장 높은 호환성)
            const url = `https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent?key=${apiKey}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }]
                })
            });

            const data = await response.json();
            if (data.error) throw new Error(data.error.message);

            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            res.json({ text });

        } else {
            // ChatGPT (GPT-4o)
            const response = await fetch('https://api.openai.com/v1/chat/completions', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                },
                body: JSON.stringify({
                    model: "gpt-4o",
                    messages: [{ role: "user", content: prompt }]
                })
            });
            const data = await response.json();
            res.json({ text: data.choices?.[0]?.message?.content });
        }
    } catch (error) {
        console.error("[SERVER] AI Error:", error.message);
        res.status(500).json({ error: error.message });
    }
});

app.get('*', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); });

app.listen(port, '0.0.0.0', () => {
    console.log(`🚀 Safe API Server running at http://0.0.0.0:${port}`);
});
