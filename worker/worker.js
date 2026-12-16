export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || "*";
    const permitted = allowed === "*" || origin === allowed;
    const headers = {
      "Access-Control-Allow-Origin": permitted ? (allowed === "*" ? "*" : origin) : "null",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8",
      "Vary": "Origin"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (!permitted) return new Response(JSON.stringify({error:"Origin not allowed"}), {status:403,headers});
    if (new URL(request.url).pathname !== "/analyze") return new Response(JSON.stringify({error:"Not found"}),{status:404,headers});
    if (request.method !== "POST") return new Response(JSON.stringify({error:"Method not allowed"}),{status:405,headers});
    if (!env.GEMINI_API_KEY) return new Response(JSON.stringify({error:"AI key is not configured"}),{status:503,headers});
    try {
      const body = await request.json();
      const cvText = String(body.text || "").slice(0, 24000);
      const language = body.language === "bn" ? "Bengali" : "English";
      if (cvText.trim().length < 40) return new Response(JSON.stringify({error:"Not enough CV text"}),{status:400,headers});
      const prompt = `Review this CV in ${language}. Return ONLY valid JSON with keys: score (0-100), summary, strengths (array), issues (array), improvements (array), grammar, ats, missing (array). Be constructive and specific. Do not invent skills, jobs, qualifications or facts. Explain that ATS feedback is an estimate, not a guarantee. CV text:\n${cvText}`;
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY), {
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.2,responseMimeType:"application/json"}})
      });
      if (!response.ok) return new Response(JSON.stringify({error:"AI provider request failed"}),{status:502,headers});
      const data = await response.json();
      const output = data.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("") || "";
      return new Response(JSON.stringify(JSON.parse(output)),{headers});
    } catch (e) {
      return new Response(JSON.stringify({error:e.message || "Analysis failed"}),{status:500,headers});
    }
  }
};