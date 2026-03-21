export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // CORS Headers
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    // Preflight request (CORS)
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      // 1. [GET] /api/settings - Firestore REST API 사용
      if (path === '/api/settings') {
        const projectId = env.FIREBASE_PROJECT_ID;
        const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/global_config`;
        
        const response = await fetch(firestoreUrl);
        const data = await response.json();
        
        if (data.error) throw new Error(data.error.message);

        // Firestore REST API의 복잡한 구조를 간단한 JSON으로 변환
        const fields = data.fields || {};
        const settings = {};
        for (const [key, val] of Object.entries(fields)) {
          settings[key] = val.stringValue || val.integerValue || val.booleanValue || "";
        }
        
        return new Response(JSON.stringify(settings), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // 2. [POST] /api/news - 외부 API 프록시
      if (path === '/api/news' && request.method === 'POST') {
        const { apiUrl } = await request.json();
        const response = await fetch(apiUrl);
        const data = await response.json();
        
        return new Response(JSON.stringify(data), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // 3. [POST] /api/generate - AI 기사 생성 (Gemini / OpenAI)
      if (path === '/api/generate' && request.method === 'POST') {
        const { prompt, apiKey, engine } = await request.json();

        if (engine === 'gemini') {
          const aiUrl = `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
          const aiRes = await fetch(aiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
          });
          const data = await aiRes.json();
          if (data.error) throw new Error(data.error.message);
          const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
          return new Response(JSON.stringify({ text }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        } else {
          // ChatGPT (OpenAI)
          const aiRes = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
            body: JSON.stringify({
              model: "gpt-4o",
              messages: [{ role: "user", content: prompt }]
            })
          });
          const data = await aiRes.json();
          return new Response(JSON.stringify({ text: data.choices?.[0]?.message?.content }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }
      }

      // 4. 나머지 요청에 대해서는 404 또는 기본 응답
      return new Response("Not Found", { status: 404, headers: corsHeaders });

    } catch (e) {
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};
