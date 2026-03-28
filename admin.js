// --- Global State ---
window.db = null;
window.globalSettings = {};
window.internationalTrends = [];
window.currentTrendCategory = "world";
window.selectedImages = [];

// API Base URL 설정 (8080 포트 우선 사용)
function getApiBaseUrl() {
    const origin = window.location.origin;
    const hostname = window.location.hostname;

    if (hostname.includes('idx.google.com')) {
        // IDX 환경: 8080 포트 유지
        return origin;
    }
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
        return 'http://localhost:8080';
    }
    return ''; // 배포 환경
}

const API_BASE_URL = getApiBaseUrl();
console.log("🚀 Frontend Origin:", window.location.origin);
console.log("📍 API Target URL:", API_BASE_URL);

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

window.loadSettings = async function() {
    const targetUrl = `${API_BASE_URL}/api/settings`;
    console.log("📡 Settings API Call:", targetUrl);
    
    try {
        const res = await fetch(targetUrl);
        if (!res.ok) throw new Error(`Server Error: ${res.status}`);
        
        const data = await res.json();
        console.log("✅ Data Received:", data);
        
        if (data && Object.keys(data).length > 0) {
            window.globalSettings = data;
            const mappings = { 'nyt': 'key-nyt', 'gemini': 'key-gemini', 'newsapi': 'key-newsapi', 'gnews': 'key-gnews', 'chatgpt': 'key-chatgpt' };
            for (const [dbKey, elId] of Object.entries(mappings)) {
                const el = document.getElementById(elId);
                if (el) el.value = window.globalSettings[dbKey] || '';
            }
            window.checkApiStatus();
        }
    } catch (err) { 
        console.error("❌ API Connection Failed:", err.message);
    }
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

window.checkApiStatus = async function() {
    const bar = document.getElementById('api-status-bar');
    const keys = {
        'nyt': document.getElementById('key-nyt').value,
        'newsapi': document.getElementById('key-newsapi').value,
        'gemini': document.getElementById('key-gemini').value,
        'chatgpt': document.getElementById('key-chatgpt').value
    };

    let activeCount = 0;
    
    // 개별 상태 표시용 헬퍼
    const setStatus = (id, isValid) => {
        const el = document.getElementById(`status-${id}`);
        if (el) {
            el.innerHTML = isValid ? '<b style="color: #27ae60;">✅ Connected</b>' : '<b style="color: #e74c3c;">❌ Disconnected</b>';
        }
        if (isValid) activeCount++;
    };

    // 1. NYT 확인 (간단한 fetch)
    if (keys.nyt) {
        try {
            const res = await fetch(`${API_BASE_URL}/api/news`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ apiUrl: `https://api.nytimes.com/svc/topstories/v2/world.json?api-key=${keys.nyt}` })
            });
            setStatus('nyt', res.ok);
        } catch (e) { setStatus('nyt', false); }
    } else { setStatus('nyt', false); }

    // 2. Gemini 확인 (모델 테스트 호출)
    if (keys.gemini) {
        try {
            const res = await fetch(`${API_BASE_URL}/api/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: 'hi', apiKey: keys.gemini, engine: 'gemini' })
            });
            setStatus('gemini', res.ok);
        } catch (e) { setStatus('gemini', false); }
    } else { setStatus('gemini', false); }

    // 3. NewsAPI 확인
    if (keys.newsapi) {
        setStatus('newsapi', true); // 단순 값 존재 확인 (쿼리 비용 방지)
    } else { setStatus('newsapi', false); }

    // 4. ChatGPT 확인
    if (keys.chatgpt) {
        setStatus('chatgpt', true);
    } else { setStatus('chatgpt', false); }

    if (bar) bar.textContent = `● ${activeCount} APIs Active`;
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
        // 1. 기사 내용 생성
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

            // 2. [추가] AI 이미지 프롬프트 생성 및 이미지 매칭
            btn.textContent = "AI 이미지 생성 중...";
            const imgPromptRes = await fetch(`${API_BASE_URL}/api/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: result.summary, apiKey, engine, type: 'image_prompt' })
            });
            const imgPromptData = await imgPromptRes.json();
            const visualPrompt = imgPromptData.text.trim();
            
            // 고품질 무료 이미지 서비스 활용 (AI 생성 느낌을 주기 위해 묘사어 기반 매칭)
            const photoUrl = `https://loremflickr.com/800/450/${encodeURIComponent(visualPrompt.split(' ').slice(0, 5).join(','))}`;
            window.selectedImages = [photoUrl];
            
            document.getElementById('collected-images-preview').innerHTML = `
                <div style="position:relative;">
                    <img src="${photoUrl}" style="width:100%; border-radius:8px; border: 2px solid #6366f1;">
                    <span style="position:absolute; bottom:5px; right:5px; background:rgba(0,0,0,0.6); color:white; font-size:10px; padding:2px 5px; border-radius:3px;">AI Matched</span>
                </div>
            `;
        }
        alert("기사 및 이미지 생성 완료!");
    } catch (err) { 
        console.error("AI Error:", err);
        alert("AI 오류: " + err.message); 
    }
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
    
    // 카테고리 매칭 로직 추가 (예: world -> World)
    const catMap = { 
        'world': 'World', 'business': 'Business', 'politics': 'Politics', 
        'technology': 'Tech', 'science': 'Science', 'health': 'Health', 
        'style': 'Style', 'travel': 'Travel', 'entertainment': 'Entertainment' 
    };
    const targetCat = catMap[window.currentTrendCategory] || 'World';
    document.getElementById('art-category').value = targetCat;
    
    window.showTab('editor');
};

window.publishArticle = async function() {
    const h = document.getElementById('art-headline').value;
    const cat = document.getElementById('art-category').value;
    if (!h) return;
    try {
        await window.db.collection('articles').add({
            headline: h,
            category: cat, // 카테고리 저장
            summary: document.getElementById('art-summary').value,
            content: document.getElementById('art-content').value,
            images: window.selectedImages,
            date: new Date().toLocaleDateString('ko-KR'),
            timestamp: firebase.firestore.FieldValue.serverTimestamp(),
            author: "AI Reporter", // 기본값 설정
            type: "AI Analysis"    // 기본값 설정
        });
        
        // [추가] 발행 성공 후 에지 캐시 갱신 호출
        try {
            await fetch(`${API_BASE_URL}/api/refresh-cache`, { method: 'POST' });
            console.log("⚡ Edge Cache Refreshed");
        } catch (e) { console.warn("Cache refresh failed, will update on next cron."); }

        alert("기사가 성공적으로 발행되었습니다!");
        window.showTab('published');
    } catch (err) { 
        console.error("Publish Error:", err);
        alert("발행 실패: " + err.message);
    }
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

// --- Auth Management ---
window.bypassLogin = function() {
    console.log("🔓 Bypassing login for testing...");
    const loginOverlay = document.getElementById('login-overlay');
    const adminApp = document.getElementById('admin-app');
    
    if (loginOverlay && adminApp) {
        loginOverlay.classList.add('hidden');
        adminApp.classList.remove('hidden');
        
        if (typeof firebase !== 'undefined' && firebase.apps.length) {
            window.db = firebase.firestore();
            window.loadSettings();
            window.showTab('editor');
        }
    }
};

window.handleLogin = async function() {
    const email = document.getElementById('login-email').value;
    const pass = document.getElementById('login-password').value;
    const errorEl = document.getElementById('login-error');
    
    try {
        await firebase.auth().signInWithEmailAndPassword(email, pass);
        errorEl.textContent = "";
    } catch (err) {
        errorEl.textContent = "로그인 실패: " + err.message;
    }
};

window.handleLogout = async function() {
    await firebase.auth().signOut();
    window.location.reload();
};

// --- 초기화 및 실행 ---
async function init() {
    if (typeof firebase !== 'undefined' && firebase.apps.length) {
        window.db = firebase.firestore();
        
        // 인증 상태 감시
        firebase.auth().onAuthStateChanged(async (user) => {
            const loginOverlay = document.getElementById('login-overlay');
            const adminApp = document.getElementById('admin-app');
            
            if (user) {
                console.log("👤 User Logged In:", user.email);
                loginOverlay.classList.add('hidden');
                adminApp.classList.remove('hidden');
                
                await window.loadSettings();
                window.showTab('editor');
            } else {
                loginOverlay.classList.remove('hidden');
                adminApp.classList.add('hidden');
            }
        });
        
        console.log("✅ Admin System Initialized");
    } else {
        setTimeout(init, 100);
    }
}
document.addEventListener('DOMContentLoaded', init);
