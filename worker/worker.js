const SITE_ORIGIN = "https://mhsupto7860.github.io";

const json = (data, status, origin) => new Response(JSON.stringify(data), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin",
    "Cache-Control": "no-store"
  }
});

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = env.ALLOWED_ORIGIN || SITE_ORIGIN;
    const corsOrigin = origin === allowed ? origin : "null";

    if (request.method === "OPTIONS") {
      if (origin !== allowed) return json({ error: "Origin not allowed" }, 403, "null");
      return new Response(null, { status: 204, headers: {
        "Access-Control-Allow-Origin": corsOrigin,
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
      }});
    }

    if (origin !== allowed) return json({ error: "Origin not allowed" }, 403, "null");
    const url = new URL(request.url);
    if (url.pathname !== "/analyze") return json({ error: "Not found" }, 404, corsOrigin);
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, corsOrigin);
    if (!env.GEMINI_API_KEY) return json({ error: "Gemini API key is not configured yet." }, 503, corsOrigin);

    try {
      const size = Number(request.headers.get("Content-Length") || 0);
      if (size > 120000) return json({ error: "Request is too large." }, 413, corsOrigin);
      const body = await request.json();
      const cv = String(body.text || "").replace(/\u0000/g, "").slice(0, 24000).trim();
      const job = String(body.jobDescription || "").slice(0, 8000).trim();
      const lang = body.language === "bn" ? "Bengali" : "English";
      if (cv.length < 80) return json({ error: "Not enough readable CV text. Please upload a text-based PDF or DOCX." }, 400, corsOrigin);

      const prompt = [
        "You are an expert international CV reviewer and ATS-aware career coach. Analyze in " + lang + ". Give specific evidence-based feedback.",
        "Return ONLY valid JSON with exactly these keys:",
        '{"score":0,"summary":"","strengths":[],"issues":[],"improvements":[],"grammar":"","ats":"","missing":[],"keywordMatch":[],"jobMatch":null,"rewrites":[{"section":"","original":"","suggestion":"","reason":""}],"priorityFixes":[{"priority":"high","issue":"","action":""}],"skillsEvidence":[],"experienceLevel":"","sectionsFound":[],"atsRisks":[],"countryGuidance":""}',
        "Rules: Never invent jobs, dates, degrees, skills, achievements, metrics or personal details. Do not penalize freshers for lacking paid experience; assess internships, volunteering, coursework and projects as valid evidence. Distinguish confirmed evidence from suggestions. Score CV quality, not employability or chance of hiring. Never claim to simulate a specific employer ATS. Mention that extracted text cannot reliably reveal visual layout, columns, tables, graphics, headers or footers. Provide 5-10 prioritized fixes and specific rewrites grounded only in the CV. Every priorityFixes action must give numbered, practical steps: what to change, where to change it, how to do it, and a truthful example when possible. Every rewrite must include the exact original text (or a short exact excerpt), a ready-to-use suggested replacement, and a brief reason. Never invent missing personal facts; use clearly marked placeholders only when essential. Avoid generic filler. If no job description is provided, jobMatch must be null and keywordMatch empty. If a job description exists, estimate match based on demonstrated evidence, identify matched and missing requirements, and never advise adding skills the candidate does not have. Include concise country guidance but do not assume a country. All user-facing text must be in " + lang + ".",
        "CV TEXT:\n" + cv,
        job ? "JOB DESCRIPTION:\n" + job : ""
      ].filter(Boolean).join("\n\n");

      const model = env.GEMINI_MODEL || "gemini-3.5-flash-lite";
      const upstream = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent?key=" + encodeURIComponent(env.GEMINI_API_KEY), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.2, responseMimeType: "application/json" }
        })
      });

      if (upstream.status === 429) return json({ error: "Gemini free-tier usage limit reached. Please try again later." }, 429, corsOrigin);
      if (!upstream.ok) {
        const details = await upstream.text();
        console.error("Gemini API error:", upstream.status, details.slice(0, 1000));
        return json({ error: "Gemini could not complete the analysis. Please check the API key and model access, then try again." }, 502, corsOrigin);
      }

      const data = await upstream.json();
      const output = data.candidates?.[0]?.content?.parts?.map(part => part.text || "").join("") || "";
      const report = JSON.parse(output);
      if (!Number.isFinite(Number(report.score))) throw new Error("Invalid report score");
      report.score = Math.max(0, Math.min(100, Math.round(Number(report.score))));
      return json(report, 200, corsOrigin);
    } catch (error) {
      console.error("CV analysis error:", error);
      return json({ error: "Could not analyze this CV. Please check the file and try again." }, 500, corsOrigin);
    }
  }
};
