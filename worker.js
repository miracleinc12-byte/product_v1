export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    try {
      if (path === '/api/settings') {
        const projectId = env.FIREBASE_PROJECT_ID || "product-345fd";
        const firestoreUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/global_config`;
        
        console.log("Fetching from Firestore REST API:", firestoreUrl);
        
        const response = await fetch(firestoreUrl);
        const data = await response.json();
        
        // 문서가 아직 없거나 권한 에러가 날 경우 빈 객체 반환
        if (data.error) {
          console.error("Firestore Error:", data.error.message);
          return new Response(JSON.stringify({}), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          });
        }

        const fields = data.fields || {};
        const settings = {};
        for (const [key, val] of Object.entries(fields)) {
          // Firestore REST API는 데이터 타입별로 필드가 나뉩니다.
          settings[key] = val.stringValue || val.integerValue || val.booleanValue || "";
        }
        
        return new Response(JSON.stringify(settings), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // 뉴스 및 AI 프록시 (기존과 동일)
      if (path === '/api/news' && request.method === 'POST') {
        const { apiUrl } = await request.json();
        const response = await fetch(apiUrl);
        const data = await response.json();
        return new Response(JSON.stringify(data), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      if (path === '/api/generate' && request.method === 'POST') {
        const { prompt, apiKey, engine } = await request.json();
        const aiUrl = engine === 'gemini' 
          ? `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${apiKey}`
          : 'https://api.openai.com/v1/chat/completions';
        
        const aiBody = engine === 'gemini' 
          ? JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
          : JSON.stringify({ model: "gpt-4o", messages: [{ role: "user", content: prompt }] });

        const aiHeaders = { 'Content-Type': 'application/json' };
        if (engine !== 'gemini') aiHeaders['Authorization'] = `Bearer ${apiKey}`;

        const aiRes = await fetch(aiUrl, { method: 'POST', headers: aiHeaders, body: aiBody });
        const data = await aiRes.json();
        const text = engine === 'gemini' ? data.candidates?.[0]?.content?.parts?.[0]?.text : data.choices?.[0]?.message?.content;
        return new Response(JSON.stringify({ text }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      return new Response("Not Found", { status: 404, headers: corsHeaders });

    } catch (e) {
      console.error("Worker Catch Error:", e.message);
      return new Response(JSON.stringify({ error: e.message }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};
