const admin = require('firebase-admin');
const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

// --- Initialization ---
// To run this, you need a serviceAccountKey.json from Firebase Console
// or use environment variables if running in Cloud Functions.
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT ? 
    JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT) : null;

if (serviceAccount) {
    admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
    });
} else {
    console.warn("Firebase Service Account not found. Firestore operations will fail.");
}

const db = admin.firestore();

// API Keys from environment
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const NEWS_API_KEY = process.env.NEWS_API_KEY;

const categories = ["World", "Business", "Tech", "Science", "Health", "Politics", "Style", "Travel"];

// --- Logic ---

async function getTrends(category) {
    console.log(`Fetching trends for ${category}...`);
    try {
        const url = `https://newsapi.org/v2/top-headlines?country=us&category=${category.toLowerCase()}&apiKey=${NEWS_API_KEY}`;
        const res = await fetch(url);
        const data = await res.json();
        return data.articles || [];
    } catch (err) {
        console.error("Error fetching trends:", err);
        return [];
    }
}

async function generateArticle(trend, category) {
    const prompt = `
        You are a senior journalist for "The Modern Times". 
        Write a professional news article based on this trend: "${trend.title}".
        Category: ${category}
        Source Summary: ${trend.description}
        
        Requirements:
        1. Headline: Compelling and unique (do not just copy the trend title).
        2. Summary: A punchy 1-2 sentence summary.
        3. Content: 3-4 paragraphs in HTML format (using <p> tags).
        4. Author: A plausible journalist name.
        5. Tone: Objective, authoritative, NYT-style.
        
        Return the result as a JSON object:
        {
            "headline": "...",
            "summary": "...",
            "content": "...",
            "author": "...",
            "type": "Normal"
        }
    `;

    try {
        const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${GEMINI_API_KEY}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }]
            })
        });
        const result = await response.json();
        const text = result.candidates[0].content.parts[0].text;
        // Basic JSON extraction from AI response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch (err) {
        console.error("Error generating article with Gemini:", err);
        return null;
    }
}

async function automate() {
    console.log("Starting automated news generation...");
    
    let articlesGenerated = 0;
    const targetCount = Math.floor(Math.random() * 6) + 5; // 5 to 10 articles

    for (const category of categories) {
        if (articlesGenerated >= targetCount) break;

        const trends = await getTrends(category);
        if (!trends.length) continue;

        // Take a random trend from the list
        const trend = trends[Math.floor(Math.random() * trends.length)];
        
        // Check for duplicates in Firestore
        const existing = await db.collection('articles')
            .where('headline', '==', trend.title)
            .get();

        if (!existing.empty) {
            console.log(`Skipping duplicate: ${trend.title}`);
            continue;
        }

        const article = await generateArticle(trend, category);
        if (article) {
            const finalArticle = {
                ...article,
                category: category,
                image: trend.urlToImage || "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=1200",
                date: new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }),
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            };

            await db.collection('articles').add(finalArticle);
            console.log(`Published: ${finalArticle.headline} (${category})`);
            articlesGenerated++;
        }
    }

    console.log(`Done. Total articles generated: ${articlesGenerated}`);
}

// Run if called directly
if (require.main === module) {
    automate().catch(console.error);
}

module.exports = { automate };
