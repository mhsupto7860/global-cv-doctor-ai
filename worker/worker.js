const SITE_ORIGIN = "https://mhsupto7860.github.io";
const json = (data, status, origin) => new Response(JSON.stringify(data), { status, headers: { "Content-Type":"application/json; charset=utf-8", "Access-Control-Allow-Origin":origin, "Access-Control-Allow-Methods":"POST, OPTIONS", "Access-Control-Allow-Headers":"Content-Type", "Vary":"Origin", "Cache-Control":"no-store" }});
export default {
 async fetch(request, env) {
  const origin=request.headers.get("Origin")||""; const allowed=env.ALLOWED_ORIGIN||SITE_ORIGIN; const cors=origin===allowed?origin:"null";
  if(request.method==="OPTIONS"){ if(origin!==allowed)return json({error:"Origin not allowed"},403,"null"); return new Response(null,{status:204,headers:{"Access-Control-Allow-Origin":cors,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type","Access-Control-Max-Age":"86400","Vary":"Origin"}}); }
  if(origin!==allowed)return json({error:"Origin not allowed"},403,"null");
  const url=new URL(request.url); if(url.pathname!=="/analyze")return json({error:"Not found"},404,cors); if(request.method!=="POST")return json({error:"Method not allowed"},405,cors);
  if(!env.GROQ_API_KEY)return json({error:"Groq API key is not configured yet."},503,cors);
  try {
   const size=Number(request.headers.get("Content-Length")||0); if(size>120000)return json({error:"Request is too large."},413,cors);
   const body=await request.json(); const cv=String(body.text||"").replace(/\u0000/g,"").slice(0,24000).trim(); const job=String(body.jobDescription||"").slice(0,8000).trim(); const lang=body.language==="bn"?"Bengali":"English";
   if(cv.length<80)return json({error:"Not enough readable CV text. Please upload a text-based PDF or DOCX."},400,cors);
   const prompt = [
    "You are a careful professional CV reviewer. Analyze the CV in "+lang+". Return ONLY valid JSON, no markdown, with exactly these keys:",
    '{ "score":0, "summary":"", "strengths":[], "issues":[], "improvements":[], "grammar":"", "ats":"", "missing":[], "keywordMatch":[], "jobMatch":null, "rewrites":[{"section":"","suggestion":""}] }',
    "Rules: Never invent jobs, dates, degrees, skills, achievements, metrics or personal details. Do not penalize freshers for having no work experience; suggest projects, internships or coursework where appropriate. Separate observed facts from recommendations. ATS is an estimate, not a guarantee. Extracted text cannot reliably reveal visual layout, columns, tables, headers or footers; state this limitation. If no job description is provided, jobMatch must be null and keywordMatch an empty array. Keep arrays concise and useful. Write all user-facing text in "+lang+".",
    "CV TEXT:", cv, job ? "JOB DESCRIPTION:\n"+job : ""
   ].join("\n\n");
   const upstream=await fetch("https://api.groq.com/openai/v1/chat/completions",{method:"POST",headers:{"Authorization":"Bearer "+env.GROQ_API_KEY,"Content-Type":"application/json"},body:JSON.stringify({model:env.GROQ_MODEL||"openai/gpt-oss-120b",messages:[{role:"system",content:"You are a precise CV reviewer. Follow the requested JSON schema exactly."},{role:"user",content:prompt}],temperature:0.2,max_completion_tokens:2200,response_format:{type:"json_object"}})});
   if(upstream.status===429)return json({error:"The free AI usage limit has been reached. Please try again later."},429,cors);
   if(!upstream.ok){const details=await upstream.text();console.error("Groq API error:",upstream.status,details.slice(0,1000));return json({error:"Groq could not complete the analysis. Please try again later."},502,cors);}
   const data=await upstream.json(); const output=data.choices?.[0]?.message?.content||""; const report=JSON.parse(output); if(!Number.isFinite(Number(report.score)))throw new Error("Invalid report score"); report.score=Math.max(0,Math.min(100,Math.round(Number(report.score)))); return json(report,200,cors);
  } catch(error){console.error("CV analysis error:",error);return json({error:"Could not analyze this CV. Please check the file and try again."},500,cors);}
 }
};