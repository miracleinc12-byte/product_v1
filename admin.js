// --- Firebase Initialization (Web SDK Compat) ---
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT_ID.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
    appId: "YOUR_APP_ID"
};

if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.firestore();

// Global State
let selectedTrendingImage = "";
let currentTrendCategory = "world";
let internationalTrends = [];

// 카테고리별 글로벌 검색 최적화 매핑
const categoryMap = {
    'world': { apiCat: 'general', q: 'world news', gNewsCat: 'world', nytSection: 'world' },
    'business': { apiCat: 'business', q: 'economy business', gNewsCat: 'business', nytSection: 'business' },
    'politics': { apiCat: 'politics', q: 'politics government', gNewsCat: 'nation', nytSection: 'politics' },
    'technology': { apiCat: 'technology', q: 'tech innovation', gNewsCat: 'technology', nytSection: 'technology' },
    'science': { apiCat: 'science', q: 'science discovery', gNewsCat: 'science', nytSection: 'science' },
    'health': { apiCat: 'health', q: 'medical health', gNewsCat: 'health', nytSection: 'health' },
    'style': { apiCat: 'entertainment', q: 'fashion luxury style', gNewsCat: 'entertainment', nytSection: 'fashion' },
    'travel': { apiCat: 'general', q: 'travel destination tourism', gNewsCat: 'general', nytSection: 'travel' },
    'opinion': { apiCat: 'general', q: 'opinion editorial column', gNewsCat: 'general', nytSection: 'opinion' },
    'entertainment': { apiCat: 'entertainment', q: 'hollywood celebrity movie', gNewsCat: 'entertainment', nytSection: 'theater' },
    'markets': { apiCat: 'business', q: 'stock market finance crypto', gNewsCat: 'business', nytSection: 'business' }
};

// --- Settings ---
function saveSettings() {
    const settings = {
        newsapi: document.getElementById('key-newsapi').value,
        gnews: document.getElementById('key-gnews').value,
        nyt: document.getElementById('key-nyt').value,
        gemini: document.getElementById('key-gemini').value,
        chatgpt: document.getElementById('key-chatgpt').value
    };
    localStorage.setItem('admin_api_keys', JSON.stringify(settings));
    alert("Global Settings Saved.");
    checkApiStatus();
}

function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('admin_api_keys') || '{}');
    if (document.getElementById('key-newsapi')) {
        document.getElementById('key-newsapi').value = settings.newsapi || '';
        document.getElementById('key-gnews').value = settings.gnews || '';
        document.getElementById('key-nyt').value = settings.nyt || '';
        document.getElementById('key-gemini').value = settings.gemini || '';
        document.getElementById('key-chatgpt').value = settings.chatgpt || '';
    }
    checkApiStatus();
}

function checkApiStatus() {
    const settings = JSON.parse(localStorage.getItem('admin_api_keys') || '{}');
    const bar = document.getElementById('api-status-bar');
    if (!bar) return;
    let count = 0;
    if (settings.newsapi) count++;
    if (settings.gnews) count++;
    if (settings.nyt) count++;
    if (settings.gemini) count++;
    
    if (count > 0) {
        bar.style.background = "#e6f4ea"; bar.style.color = "#1e8e3e";
        bar.textContent = `● GLOBAL APIs Connected (${count} Active)`;
    } else {
        bar.style.background = "#fce8e6"; bar.style.color = "#d93025";
        bar.textContent = "○ Global Keys Required";
    }
}

// --- Trending Core ---
function setTrendCategory(cat, btn) {
    currentTrendCategory = cat;
    document.querySelectorAll('#trend-category-filter .btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    const title = document.getElementById('current-cat-name');
    if (title && btn) title.textContent = btn.textContent;
    fetchLiveTrends();
}

function renderTrends() {
    const el = document.getElementById('trending-list-international');
    if (!el) return;
    el.innerHTML = internationalTrends.length ? '' : '<tr><td colspan="3" style="text-align:center; padding:30px;">No global trends found. Check API keys.</td></tr>';
    
    internationalTrends.forEach(item => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>
                <div style="font-size:11px; font-weight:700;">${item.topic}</div>
                <div style="font-size:9px; color:#888; margin-top:2px;">
                    <span style="color:var(--accent); font-weight:800;">${item.source}</span> • #${item.category}
                </div>
            </td>
            <td><span class="badge" style="font-size:9px;">${item.interest}</span></td>
            <td><button class="btn btn-accent" style="padding: 3px 8px; font-size: 9px;" onclick="draftFromTrending('${item.topic.replace(/'/g, "\\'")}', '${item.category}', '${item.image}', '${item.url}')">Draft</button></td>
        `;
        el.appendChild(row);
    });
}

async function fetchLiveTrends(event) {
    const settings = JSON.parse(localStorage.getItem('admin_api_keys') || '{}');
    const btn = event ? event.currentTarget : null;
    if (btn) { btn.textContent = "Syncing..."; btn.disabled = true; }

    const config = categoryMap[currentTrendCategory] || categoryMap['world'];

    try {
        // NYT Top Stories
        const fetchNYT = async () => {
            if (!settings.nyt) return [];
            try {
                const section = config.nytSection || 'home';
                const url = `https://api.nytimes.com/svc/topstories/v2/${section}.json?api-key=${settings.nyt}`;
                const res = await fetch(url);
                const data = await res.json();
                return (data.results || []).slice(0, 15).map(a => ({
                    topic: a.title, category: currentTrendCategory.toUpperCase(), source: "The NYT", interest: "High", image: a.multimedia?.[0]?.url || "", url: a.url
                }));
            } catch { return []; }
        };

        // NewsAPI International
        const fetchNewsAPI = async () => {
            if (!settings.newsapi) return [];
            try {
                const targetUrl = `https://newsapi.org/v2/top-headlines?country=us&category=${config.apiCat}&q=${encodeURIComponent(config.q)}&apiKey=${settings.newsapi}`;
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
                const res = await fetch(proxyUrl);
                const data = await res.json();
                return (data.articles || []).map(a => ({
                    topic: a.title, category: currentTrendCategory.toUpperCase(), source: "NewsAPI", interest: "Live", image: a.urlToImage || "", url: a.url
                }));
            } catch { return []; }
        };

        // Google Trends US
        const fetchGoogle = async () => {
            try {
                const targetUrl = `https://trends.google.com/trends/trendingsearches/daily/rss?geo=US`;
                const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
                const res = await fetch(proxyUrl);
                const xmlText = await res.text();
                const items = new DOMParser().parseFromString(xmlText, "text/xml").querySelectorAll("item");
                return Array.from(items).map(item => ({
                    topic: item.querySelector("title").textContent,
                    category: "TREND",
                    source: "Google",
                    interest: item.getElementsByTagName("ht:approx_traffic")[0]?.textContent || "Hot",
                    image: item.getElementsByTagName("ht:news_item")[0]?.getElementsByTagName("ht:news_item_picture")[0]?.textContent || "",
                    url: item.getElementsByTagName("ht:news_item")[0]?.getElementsByTagName("ht:news_item_url")[0]?.textContent || ""
                }));
            } catch { return []; }
        };

        const [nyt, news, gTrends] = await Promise.all([fetchNYT(), fetchNewsAPI(), fetchGoogle()]);

        // Merge and show up to 30 items for a dense global view
        internationalTrends = [...nyt, ...news, ...gTrends].slice(0, 30);

        if (!internationalTrends.length) {
            internationalTrends = [{ topic: `Global trend data for ${currentTrendCategory} not available.`, category: "N/A", source: "System", interest: "-", image: "", url: "" }];
        }

        renderTrends();

    } catch (err) {
        console.error("Fetch Error:", err);
    } finally {
        if (btn) { btn.textContent = "Refresh Global Feed"; btn.disabled = false; }
    }
}

// --- Utils & Editor ---
function draftFromTrending(topic, category, image, url) {
    document.getElementById('art-headline').value = topic;
    document.getElementById('art-category').value = "World";
    document.getElementById('art-source-url').value = url;
    selectedTrendingImage = image;
    showTab('editor');
    aiGenerate();
}

async function aiGenerate() {
    const headline = document.getElementById('art-headline').value;
    if (!headline) return;
    const btn = document.querySelector('.btn-ai');
    btn.textContent = "AI Analyzing..."; btn.disabled = true;

    setTimeout(() => {
        document.getElementById('art-summary').value = `[Global Insight] A deep dive into: ${headline}`;
        document.getElementById('art-content').value = `<p>Real-time global analysis shows this topic is currently leading discussions in its field.</p><p>Source: <a href="${document.getElementById('art-source-url').value}" target="_blank">Full Report</a></p>`;
        document.getElementById('art-image').value = selectedTrendingImage || "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=1200";
        btn.textContent = "AI Draft Created"; btn.disabled = false;
    }, 1000);
}

async function publishArticle() {
    const h = document.getElementById('art-headline').value;
    const c = document.getElementById('art-content').value;
    if (!h || !c) { alert("Missing Content"); return; }
    
    const article = {
        headline: h,
        summary: document.getElementById('art-summary').value,
        content: c,
        category: document.getElementById('art-category').value,
        image: document.getElementById('art-image').value || "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&q=80&w=1200",
        author: "AI Reporter",
        date: new Date().toLocaleDateString('en-US'),
        type: document.getElementById('art-type').value,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
    };

    try {
        await db.collection('articles').add(article);
        alert("Article Published Globally!");
        showTab('published');
    } catch (err) {
        console.error("Publish Error:", err);
        alert("Failed to publish to Firestore.");
    }
}

async function loadPublished() {
    const list = document.getElementById('published-list');
    if (!list) return;
    
    try {
        const snapshot = await db.collection('articles').orderBy('timestamp', 'desc').limit(20).get();
        if (snapshot.empty) {
            list.innerHTML = '<p style="text-align:center;">No published articles.</p>';
            return;
        }
        
        list.innerHTML = snapshot.docs.map(doc => {
            const a = doc.data();
            return `
                <div style="border-bottom:1px solid #eee; padding:15px 0; display:flex; justify-content:space-between; align-items:center;">
                    <div><strong>${a.headline}</strong><br><small>${a.category} • ${a.date}</small></div>
                    <button class="btn" style="background:#d42027; padding:5px 10px;" onclick="deleteArticle('${doc.id}')">Delete</button>
                </div>
            `;
        }).join('');
    } catch (err) {
        console.error("Load Error:", err);
        list.innerHTML = '<p style="text-align:center; color:red;">Error loading articles from Firestore.</p>';
    }
}

async function deleteArticle(id) {
    if(!confirm("Delete this article?")) return;
    try {
        await db.collection('articles').doc(id).delete();
        loadPublished();
    } catch (err) {
        alert("Delete failed.");
    }
}

document.addEventListener('DOMContentLoaded', () => {
    loadSettings();
    fetchLiveTrends();
});
