// --- Global State ---
window.db = null;
window.globalSettings = {};
window.internationalTrends = [];
window.currentTrendCategory = "world";
window.selectedImages = [];

// API Base URL (Cloudflare Workers 배포 시 도메인에 맞춰 설정)
// IDX 환경에서는 호스트네임 앞의 포트번호(예: 8080-)를 8787-로 바꿔야 합니다.
const API_BASE_URL = window.location.hostname.includes('idx.google.com') 
    ? window.location.origin.replace(/\/\/\d+-/, "//8787-")
    : (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' ? 'http://localhost:8787' : ''); 

// --- [핵심] 모든 함수를 window에 즉시 등록하여 ReferenceError 원천 차단 ---

window.showTab = function(tabId) {
    console.log("Switching Tab:", tabId);
    document.querySelectorAll('.tab-content').forEach(t => t.classList.add('hidden'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const target = document.getElementById('tab-' + tabId);
    if (target) target.classList.remove('hidden');
    document.getElementById('nav-' + tabId)?.classList.add('active');

    if (tabId === 'published') window.loadPublished();
    if (tabId === 'settings') window.loadSettings();
    if (tabId === 'trending') window.fetchLiveTrends();
};

window.setTrendCategory = function(category, btn) {
    console.log("Set Category:", category);
    window.currentTrendCategory = category;
    document.querySelectorAll('#trend-category-filter .btn-sm').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const catDisplay = document.getElementById('current-cat-name');
    if (catDisplay) catDisplay.textContent = btn.textContent;
    window.fetchLiveTrends();
};

window.loadSettings = async function() {
    console.log("Fetching settings from server proxy...");
    try {
        const res = await fetch(`${API_BASE_URL}/api/settings`);
        const data = await res.json();
        if (data && Object.keys(data).length > 0) {
            window.globalSettings = data;
            const mappings = { 'nyt': 'key-nyt', 'gemini': 'key-gemini', 'newsapi': 'key-newsapi', 'gnews': 'key-gnews', 'chatgpt': 'key-chatgpt' };
            for (const [dbKey, elId] of Object.entries(mappings)) {
                const el = document.getElementById(elId);
                if (el) el.value = window.globalSettings[dbKey] || '';
            }
            window.checkApiStatus();
        }
    } catch (err) { console.error("Sync Error:", err); }
};

window.saveSettings = async function() {
    const settings = {
        nyt: document.getElementById('key-nyt').value,
        gemini: document.getElementById('key-gemini').value,
        newsapi: document.getElementById('key-newsapi').value,
        chatgpt: document.getElementById('key-chatgpt').value,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    try {
        await window.db.collection('settings').doc('global_config').set(settings, { merge: true });
        window.globalSettings = settings;
        alert("설정이 저장되었습니다.");
        window.checkApiStatus();
    } catch (err) { alert("저장 실패"); }
};

window.checkApiStatus = function() {
    const bar = document.getElementById('api-status-bar');
    if (bar) {
        let count = 0;
        if (window.globalSettings.nyt) count++;
        if (window.globalSettings.gemini) count++;
        if (window.globalSettings.newsapi) count++;
        bar.textContent = `● ${count} APIs Connected`;
    }
};

window.aiGenerate = async function() {
    const h = document.getElementById('art-headline').value;
    const engine = document.getElementById('ai-engine-select').value;
    const persona = document.getElementById('ai-persona-select').value;
    const apiKey = (engine === 'gemini') ? window.globalSettings.gemini : window.globalSettings.chatgpt;

    if (!h || !apiKey) { alert("제목과 키가 필요합니다."); return; }
    const btn = document.querySelector('.btn-ai');
    btn.textContent = "AI 분석 중..."; btn.disabled = true;

    try {
        const prompt = `${persona} 스타일로 기사 "${h}" 작성. JSON응답: {"keywords":[], "summary":"", "content":""}`;
        const res = await fetch(`${API_BASE_URL}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, apiKey, engine })
        });
        const data = await res.json();
        const jsonMatch = data.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            const result = JSON.parse(jsonMatch[0]);
            document.getElementById('art-summary').value = result.summary;
            document.getElementById('art-content').value = result.content;
            document.getElementById('art-keywords').value = result.keywords.join(', ');
        }
        alert("생성 완료!");
    } catch (err) { alert("AI 오류"); }
    finally { btn.textContent = "AI 자동 초안 생성"; btn.disabled = false; }
};

window.fetchImagesByKeywords = async function() {
    const kw = document.getElementById('art-keywords').value;
    const count = document.getElementById('image-count-select').value;
    const newsKey = window.globalSettings.newsapi;
    if (!kw || !newsKey) { alert("키워드와 NewsAPI 키가 필요합니다."); return; }
    try {
        const q = kw.split(',')[0].trim();
        const res = await fetch(`${API_BASE_URL}/api/news`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiUrl: `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&pageSize=30&apiKey=${newsKey}` })
        });
        const data = await res.json();
        window.selectedImages = (data.articles || []).filter(a => a.urlToImage).map(a => a.urlToImage).slice(0, count);
        document.getElementById('collected-images-preview').innerHTML = window.selectedImages.map(url => `<img src="${url}" style="width:100%; height:80px; object-fit:cover; border-radius:4px;">`).join('');
        alert("이미지 수집 완료!");
    } catch (err) { alert("수집 실패"); }
};

window.fetchLiveTrends = async function() {
    const apiKey = window.globalSettings.nyt;
    if (!apiKey) return;
    try {
        const res = await fetch(`${API_BASE_URL}/api/news`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ apiUrl: `https://api.nytimes.com/svc/topstories/v2/${window.currentTrendCategory}.json?api-key=${apiKey}` })
        });
        const data = await res.json();
        window.internationalTrends = data.results || [];
        document.getElementById('trending-list-international').innerHTML = window.internationalTrends.map((t, idx) => `
            <tr><td>${idx+1}</td><td><b>${t.title}</b></td><td><button class="btn btn-sm" onclick="window.useTrendForDraft(${idx})">선택</button></td></tr>
        `).join('');
    } catch (err) { }
};

window.useTrendForDraft = function(idx) {
    const t = window.internationalTrends[idx];
    document.getElementById('art-headline').value = t.title;
    document.getElementById('art-summary').value = t.abstract;
    window.showTab('editor');
};

window.publishArticle = async function() {
    const h = document.getElementById('art-headline').value;
    if (!h) return;
    try {
        await window.db.collection('articles').add({
            headline: h,
            summary: document.getElementById('art-summary').value,
            content: document.getElementById('art-content').value,
            images: window.selectedImages,
            date: new Date().toLocaleDateString('ko-KR'),
            timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
        alert("발행 성공!");
        window.showTab('published');
    } catch (err) { }
};

window.loadPublished = async function() {
    try {
        const snap = await window.db.collection('articles').orderBy('timestamp', 'desc').get();
        document.getElementById('published-list').innerHTML = snap.docs.map(doc => `<div style="padding:10px; border-bottom:1px solid #eee;">${doc.data().headline}</div>`).join('');
    } catch (err) { }
};

window.previewArticle = function() {
    const h = document.getElementById('art-headline').value;
    const c = document.getElementById('art-content').value;
    const imgs = window.selectedImages.map(url => `<img src="${url}" style="width:100%; margin-bottom:10px;">`).join('');
    document.getElementById('preview-content').innerHTML = `<h1>${h}</h1>${imgs}<div>${c}</div>`;
    document.getElementById('preview-modal').classList.remove('hidden');
};

window.closePreview = function() { document.getElementById('preview-modal').classList.add('hidden'); };

// --- 초기화 및 실행 ---
async function init() {
    if (typeof firebase !== 'undefined') {
        if (!firebase.apps.length) firebase.initializeApp({
            apiKey: "AIzaSyDK3SG9ixSpUPrO1yIRxkz0vXWMOK3Ro4g",
            authDomain: "product-345fd.firebaseapp.com",
            projectId: "product-345fd",
            storageBucket: "product-345fd.firebasestorage.app",
            messagingSenderId: "53907132444",
            appId: "1:53907132444:web:59c282d658642009d3cfd9"
        });
        window.db = firebase.firestore();
        await window.loadSettings(); // 설정 먼저 로드
        window.showTab('editor'); // 그 다음 탭 표시
        console.log("✅ Admin System Ready");
    } else {
        setTimeout(init, 100);
    }
}
document.addEventListener('DOMContentLoaded', init);
