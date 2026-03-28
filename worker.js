export default {
  async fetch(request, env) {
    // ... (기존 fetch 로직은 동일)
    const url = new URL(request.url);
    const path = url.pathname;
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: corsHeaders });

    try {
      // 신규 기사 목록 조회 API (KV 캐싱 적용)
      if (path === '/api/articles' && request.method === 'GET') {
        const cached = env.MODERN_TIMES_KV ? await env.MODERN_TIMES_KV.get("articles_cache") : null;
        if (cached) {
          console.log("⚡ Serving from Edge Cache (KV)");
          return new Response(cached, { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'X-Cache': 'HIT' } });
        }
        
        const articles = await this.refreshArticlesCache(env);
        return new Response(JSON.stringify(articles), { headers: { ...corsHeaders, 'Content-Type': 'application/json', 'X-Cache': 'MISS' } });
      }

      if (path === '/api/settings') {
        const settings = await this.getGlobalSettings(env);
        return new Response(JSON.stringify(settings), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      if (path === '/api/news' && request.method === 'POST') {
        const { apiUrl } = await request.json();
        const res = await fetch(apiUrl);
        const data = await res.json();
        return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      if (path === '/api/generate' && request.method === 'POST') {
        const { prompt, apiKey, engine, type } = await request.json();
        const result = await this.generateAiContent(prompt, apiKey, engine, type);
        return new Response(JSON.stringify({ text: result }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      // 캐시 수동 갱신 API
      if (path === '/api/refresh-cache' && request.method === 'POST') {
        await this.refreshArticlesCache(env);
        return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      return new Response("Not Found", { status: 404, headers: corsHeaders });
    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
  },

  // --- 추가된 Scheduled 핸들러 (자동 발행의 핵심) ---
  async scheduled(event, env, ctx) {
    console.log("⏰ Automated Job Started:", new Date().toISOString());
    try {
      const settings = await this.getGlobalSettings(env);
      if (!settings.gemini || !settings.nyt) throw new Error("API Keys missing in Firestore settings.");

      // 1. 최신 뉴스 가져오기 (NYT World 기준)
      const newsRes = await fetch(`https://api.nytimes.com/svc/topstories/v2/world.json?api-key=${settings.nyt}`);
      const newsData = await newsRes.json();
      const topNews = newsData.results?.[0];
      if (!topNews) return;

      // 2. AI 기사 생성
      const persona = "수석 탐사 보도 기자";
      const prompt = `${persona} 스타일로 기사 "${topNews.title}" 작성. JSON응답: {"keywords":[], "summary":"", "content":"", "category":"World"}`;
      const aiResultRaw = await this.generateAiContent(prompt, settings.gemini, 'gemini');
      const jsonMatch = aiResultRaw.match(/\{[\s\S]*\}/);
      if (!jsonMatch) return;
      const article = JSON.parse(jsonMatch[0]);

      // 3. AI 이미지 매칭 (Phase 1 로직 적용)
      const imgPrompt = await this.generateAiContent(article.summary, settings.gemini, 'gemini', 'image_prompt');
      const photoUrl = `https://loremflickr.com/800/450/${encodeURIComponent(imgPrompt.trim().split(' ').slice(0, 5).join(','))}`;

      // 4. Firestore에 기사 저장 (REST API POST)
      const projectId = env.FIREBASE_PROJECT_ID || "product-345fd";
      const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/articles`;
      
      const firestoreBody = {
        fields: {
          headline: { stringValue: article.headline || topNews.title },
          summary: { stringValue: article.summary },
          content: { stringValue: article.content },
          category: { stringValue: article.category || "World" },
          image: { stringValue: photoUrl },
          date: { stringValue: new Date().toLocaleDateString('ko-KR') },
          timestamp: { timestampValue: new Date().toISOString() },
          author: { stringValue: "AI Auto-Reporter" },
          type: { stringValue: "Breaking News" }
        }
      };

      await fetch(firestoreUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(firestoreBody)
      });

      // 5. 자동 발행 성공 후 캐시 즉시 갱신
      await this.refreshArticlesCache(env);
      console.log("✅ Automated Article Published & Cache Updated:", article.headline);
    } catch (e) {
      console.error("❌ Scheduled Error:", e.message);
    }
  },

  // --- Helper Functions ---
  async refreshArticlesCache(env) {
    console.log("🔄 Updating Article Cache (Firestore -> KV)...");
    const projectId = env.FIREBASE_PROJECT_ID || "product-345fd";
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/articles?orderBy=timestamp desc&pageSize=50`;
    
    const response = await fetch(firestoreUrl);
    const data = await response.json();
    
    const articles = (data.documents || []).map(doc => {
      const f = doc.fields || {};
      return {
        id: doc.name.split('/').pop(),
        headline: f.headline?.stringValue || "",
        summary: f.summary?.stringValue || "",
        content: f.content?.stringValue || "",
        category: f.category?.stringValue || "World",
        image: f.image?.stringValue || (f.images?.arrayValue?.values?.[0]?.stringValue || ""),
        date: f.date?.stringValue || "",
        author: f.author?.stringValue || "AI Reporter",
        type: f.type?.stringValue || "Analysis"
      };
    });

    if (env.MODERN_TIMES_KV) {
      await env.MODERN_TIMES_KV.put("articles_cache", JSON.stringify(articles), { expirationTtl: 86400 });
      console.log("✅ KV Cache Updated successfully.");
    }
    return articles;
  },

  async getGlobalSettings(env) {
    const projectId = env.FIREBASE_PROJECT_ID || "product-345fd";
    const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/global_config`;
    const response = await fetch(firestoreUrl);
    const data = await response.json();
    if (data.error) return {};
    const settings = {};
    for (const [key, val] of Object.entries(data.fields || {})) {
      settings[key] = val.stringValue || val.integerValue || val.booleanValue || "";
    }
    return settings;
  },

  async generateAiContent(prompt, apiKey, engine, type) {
    let finalPrompt = prompt;
    if (type === 'image_prompt') {
      finalPrompt = `Based on this article summary: "${prompt}", generate a highly detailed, professional photography prompt for Unsplash. Respond ONLY with the prompt text (max 30 words).`;
    }
    const aiUrl = engine === 'gemini' 
      ? `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`
      : 'https://api.openai.com/v1/chat/completions';
    
    const aiBody = engine === 'gemini' 
      ? JSON.stringify({ contents: [{ parts: [{ text: finalPrompt }] }] })
      : JSON.stringify({ model: "gpt-4o", messages: [{ role: "user", content: finalPrompt }] });

    const aiRes = await fetch(aiUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: aiBody });
    const data = await aiRes.json();
    return engine === 'gemini' ? data.candidates?.[0]?.content?.parts?.[0]?.text : data.choices?.[0]?.message?.content;
  }
};
