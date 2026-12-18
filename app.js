const $=id=>document.getElementById(id);let chosen=null;
// Add the deployed Cloudflare Worker URL here after backend deployment. Never put an API key here.
const API_URL = "https://global-cv-doctor-api.s17217269906.workers.dev";
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
async function copyText(value) {
 const content=String(value||"").trim(); if(!content) return;
 try {
  if(navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(content);
  else { const field=document.createElement("textarea"); field.value=content; field.style.position="fixed"; field.style.opacity="0"; document.body.appendChild(field); field.select(); const ok=document.execCommand("copy"); field.remove(); if(!ok) throw new Error("Copy unavailable"); }
  $("status").textContent=reportLang==="bn"?"কপি হয়েছে।":"Copied to clipboard.";
 } catch { $("status").textContent=reportLang==="bn"?"কপি করা যায়নি—লেখা নির্বাচন করে কপি করুন।":"Could not copy automatically. Select the text and copy it manually."; }
}


function auditCV(raw, jobText="") {
 const s=String(raw||""), low=s.toLowerCase(), words=s.trim().split(/\s+/).filter(Boolean), tests=[];
 const add=(group,label,ok,detail,weight=1)=>tests.push({group,label,status:ok?"pass":"review",detail,weight});
 const email=/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s), phone=/(?:\+?\d[\d\s().-]{7,}\d)/.test(s);
 const linkedin=/linkedin\.com\//i.test(s), github=/github\.com\//i.test(s);
 add("Contact","Professional email",email,email?"Email detected.":"No recognizable email detected.",2);
 add("Contact","Phone number",phone,phone?"Phone-like number detected.":"No phone-like number detected.",2);
 add("Contact","LinkedIn profile",linkedin,linkedin?"LinkedIn URL detected.":"Add a LinkedIn URL if relevant.",1);
 add("Contact","Portfolio / GitHub",github||/portfolio|website|behance\.net/i.test(s),"Portfolio or GitHub link "+((github||/portfolio|website|behance\.net/i.test(s))?"detected.":"not detected."),1);
 const headings={summary:/professional summary|profile|career summary|career objective|objective|সারাংশ|ক্যারিয়ার লক্ষ্য/i,experience:/work experience|professional experience|employment history|experience|কর্ম অভিজ্ঞতা|অভিজ্ঞতা/i,education:/education|academic qualification|educational background|শিক্ষাগত যোগ্যতা/i,skills:/skills|technical skills|core competencies|দক্ষতা/i,projects:/projects|project experience|প্রজেক্ট|প্রকল্প/i,certs:/certifications|certificates|training|প্রশিক্ষণ|সার্টিফিকেট/i};
 for(const [k,re] of Object.entries(headings)) add("Structure",k[0].toUpperCase()+k.slice(1)+" section",re.test(s),re.test(s)?"Recognizable section heading found.":"No clear heading detected; add only if relevant.",k==="experience"?1:2);
 const years=(s.match(/\b(?:19|20)\d{2}\b/g)||[]).length;
 add("Structure","Dates / years",years>0,years?years+" year references detected.":"No clear year detected.",1);
 add("Structure","Readable text length",words.length>=180&&words.length<=1100,words.length+" extracted words; suitable length depends on career stage and country.",2);
 add("Structure","Standard section labels",Object.values(headings).filter(re=>re.test(s)).length>=3,"Detected "+Object.values(headings).filter(re=>re.test(s)).length+" common section headings.",2);
 const bullets=(s.match(/(?:^|\n)\s*(?:[•●▪*-]|\d+[.)])\s+/gm)||[]).length;
 add("Content","Scannable bullet points",bullets>=3,bullets+" bullet-style lines detected.",1);
 const action=/\b(led|built|created|developed|managed|improved|increased|reduced|delivered|designed|launched|organized|implemented|analyzed|supported|প্রস্তুত|পরিচালনা|উন্নয়ন)\b/i.test(s);
 add("Content","Action-oriented verbs",action,action?"Action-oriented verbs detected.":"Use specific action verbs where truthful.",1);
 const quantified=/(?:\b\d+(?:\.\d+)?\s?%|\b\d+[+]?(?:\s+(?:users|clients|customers|projects|people|months|years|days))?)/i.test(s);
 add("Content","Measurable outcomes",quantified,quantified?"Quantified outcomes detected.":"Add truthful measurable outcomes where possible.",2);
 const firstPerson=/\b(I|me|my|we|our)\b/i.test(s);
 add("Content","First-person wording",!firstPerson,firstPerson?"First-person pronouns appear; concise resume fragments are often stronger.":"First-person pronouns are not prominent.",1);
 const refs=/references available upon request|reference:/i.test(s);
 add("Content","Reference statement",!refs,refs?"A reference statement appears; references can usually be shared separately.":"No unnecessary reference statement detected.",1);
 const declaration=/declaration|I hereby declare/i.test(s);
 add("Content","Declaration statement",!declaration,declaration?"A declaration appears; often unnecessary on international resumes.":"No declaration statement detected.",1);
 const cliches=(s.match(/\b(responsible for|hardworking|team player|detail oriented|results-driven)\b/gi)||[]).length;
 add("Content","Generic phrases",cliches===0,cliches+" common generic phrases detected.",1);
 add("Readability","Length and concision",words.length<=1000,words.length>1000?"Consider removing repetition and unrelated details.":"No unusually high word count detected.",1);
 const emails=(s.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi)||[]).length;
 add("Readability","Contact consistency",emails<=1,emails>1?"Multiple email addresses found; keep one professional contact.":"No multiple-email issue detected.",1);
 add("ATS text","Text extraction",words.length>=80,"Extracted "+words.length+" words; this does not verify every ATS parser.",2);
 add("ATS text","Standard headings",Object.values(headings).filter(re=>re.test(s)).length>=3,"Common headings improve predictable parsing.",2);
 add("ATS text","Visual layout inspection",false,"Text extraction cannot reliably inspect columns, tables, graphics, headers or footers. Visually inspect the original.",1);
 add("ATS text","Scanned PDF risk",words.length>=120,"Low extracted text may indicate a scanned PDF; OCR may be needed.",1);
 add("Career fit","Experience or project evidence",headings.experience.test(s)||headings.projects.test(s),"Freshers are not penalized for no job history; projects, internships or coursework can show evidence.",2);
 add("Career fit","Training / certifications",headings.certs.test(s),"Include relevant training or certifications only.",1);
 add("Career fit","Skills section",headings.skills.test(s),"List skills relevant to the role and that you can demonstrate.",2);
 const job=String(jobText||"").toLowerCase();let matched=[],missing=[];
 if(job){
  const stop=new Set(["the","and","for","with","you","your","our","are","will","this","that","from","have","has","who","what","their","they","about","into","years","year","work","role","team","job","all","can","not","but","per","etc","able","must","should","required","preferred","skills","experience","knowledge","strong","good"]);
  const phrases=(job.match(/\b(?:project management|customer service|data analysis|microsoft office|problem solving|communication skills|quality assurance|financial reporting|digital marketing|social media|sql|python|javascript|excel|power bi|leadership|salesforce|accounting|budgeting|research|teaching|negotiation|teamwork)\b/gi)||[]).map(x=>x.toLowerCase());
  const tokens=(job.match(/[a-z][a-z+#.-]{2,}/g)||[]).filter(x=>!stop.has(x));
  const terms=[...new Set([...phrases,...tokens])].slice(0,45);
  for(const term of terms)(low.includes(term)?matched:missing).push(term);
 }
 const total=tests.reduce((a,t)=>a+t.weight,0),earned=tests.filter(t=>t.status==="pass").reduce((a,t)=>a+t.weight,0);
 return {checks:tests,score:Math.round(earned/total*100),wordCount:words.length,bulletCount:bullets,matched,missing,jobScore:job?Math.round(matched.length/Math.max(1,matched.length+missing.length)*100):null};
}

function showAIReport(r, raw=""){
 const bn=reportLang==="bn";
 const audit=auditCV(raw,$("jobDescription")?.value||"");
 const atsChecks=audit.checks.filter(x=>x.group==="ATS text"&&x.label!=="Visual layout inspection");
 const atsTotal=atsChecks.reduce((n,x)=>n+x.weight,0);
 const atsEarned=atsChecks.filter(x=>x.status==="pass").reduce((n,x)=>n+x.weight,0);
 const atsScore=Math.round(atsEarned/Math.max(1,atsTotal)*100);
 const list=(values)=>Array.isArray(values)&&values.length?values.map(x=>"<li>"+esc(typeof x==="string"?x:(x?.text||x?.suggestion||JSON.stringify(x)))+"</li>").join(""):"<li>"+(bn?"তথ্য পাওয়া যায়নি":"Not provided")+"</li>";
 const score=Math.max(0,Math.min(100,Math.round(Number(r.score)||0)));
 const jobValue=Number(r.jobMatch);
 const hasJob= r.jobMatch!==null && r.jobMatch!==undefined && r.jobMatch!=="";
 const jobCard=hasJob?'<article class="metric-card"><span class="metric-label">'+(bn?"চাকরির সঙ্গে মিল":"JOB MATCH")+'</span><strong>'+esc(Number.isFinite(jobValue)?Math.max(0,Math.min(100,Math.round(jobValue)))+"%":r.jobMatch)+'</strong><p>'+(bn?"প্রদত্ত চাকরির বিবরণের ভিত্তিতে আনুমানিক মিল":"Estimated match against the supplied job description")+'</p></article>':'';
 const scoreCard='<div class="score-panel"><div class="score-main"><span class="score-label">'+(bn?"AI CV স্কোর":"AI CV SCORE")+'</span><p class="score">'+score+'<small>/100</small></p><div class="score-track"><span style="width:'+score+'%"></span></div></div><p class="score-note">'+(bn?"এটি AI-ভিত্তিক CV পর্যালোচনা; চাকরি পাওয়ার নিশ্চয়তা বা নিয়োগের সিদ্ধান্ত নয়।":"AI-assisted CV feedback—not a hiring decision or a guarantee of employment.")+'</p></div>';
 const auditTitle=bn?"বিস্তারিত ২৫+ পয়েন্ট CV পরীক্ষা":"Detailed CV audit (25+ checks)";
 const auditHtml='<section class="audit-panel"><div class="audit-head"><div><h3>'+auditTitle+'</h3><p>'+(bn?"লেখা থেকে স্বয়ংক্রিয়ভাবে যাচাই করা হয়েছে; মূল নকশার সব দিক যাচাই করা যায় না।":"Deterministic checks on extracted text; visual layout cannot be fully verified here.")+'</p></div><strong>'+audit.score+'%</strong></div><p class="audit-meta">'+(bn?"শব্দ":"Words")+': '+audit.wordCount+' · '+(bn?"বুলেট":"Bullet lines")+': '+audit.bulletCount+'</p><div class="ats-score-card"><div><span class="metric-label">'+(bn?"ATS টেক্সট স্কোর":"ATS TEXT SCORE")+'</span><strong>'+atsScore+'<small>/100</small></strong></div><p>'+(bn?"টেক্সট এক্সট্র্যাকশন ও স্ট্যান্ডার্ড শিরোনামের ভিত্তিতে আনুমানিক স্কোর; ডিজাইন/কলাম/টেবিল যাচাই করা হয় না।":"Estimated from extracted text and standard headings; visual layout, columns and tables are not verified.")+'</p></div><div class="audit-groups">'+["Contact","Structure","Content","Readability","ATS text","Career fit"].map(group=>'<div class="audit-group"><h4>'+esc(group)+'</h4><ul>'+audit.checks.filter(x=>x.group===group).map(x=>'<li><span class="audit-status '+x.status+'">'+(x.status==="pass"?"✓":"!")+'</span><span><b>'+esc(x.label)+'</b><small>'+esc(x.detail)+'</small></span></li>').join("")+'</ul></div>').join("")+'</div>'+(audit.jobScore!==null?'<div class="keyword-panel"><h4>'+(bn?"চাকরির কীওয়ার্ড মিল":"Job description keyword coverage")+'</h4><p>'+(bn?"আনুমানিক মিল":"Estimated coverage")+': <b>'+audit.jobScore+'%</b></p><p><b>'+(bn?"মিলেছে":"Matched")+':</b> '+esc(audit.matched.join(", ")||"—")+'</p><p><b>'+(bn?"অনুপস্থিত":"Not found")+':</b> '+esc(audit.missing.join(", ")||"—")+'</p><small>'+(bn?"এটি সরল টেক্সট-ম্যাচ; সব কীওয়ার্ড দক্ষতা বা যোগ্যতা প্রমাণ করে না।":"Text matching is approximate; a keyword is not proof of a skill.")+'</small></div>':'')+'<details class="parsed-preview"><summary>'+(bn?"ATS কী লেখা পড়েছে দেখুন":"View text extracted by the parser")+'</summary><pre>'+esc(raw.slice(0,6000))+(raw.length>6000?"…":"")+'</pre></details></section>';
 const cards=[
  {title:bn?"সারাংশ":"Executive summary",body:"<p>"+esc(r.summary||"")+"</p>"},
  {title:bn?"ভালো দিক":"Strengths",body:"<ul>"+list(r.strengths)+"</ul>"},
  {title:bn?"যেসব সমস্যা ঠিক করবেন":"Issues to fix",body:"<ul>"+list(r.issues)+"</ul>"},
  {title:bn?"উন্নতির করণীয়":"Recommended improvements",body:"<ul>"+list(r.improvements)+"</ul>"},
  {title:bn?"ATS প্রস্তুতি":"ATS readiness",body:"<p>"+esc(r.ats||"")+"</p>"},
  {title:bn?"ভাষা ও ব্যাকরণ":"Writing & grammar",body:"<p>"+esc(r.grammar||"")+"</p>"},
  {title:bn?"চাকরির কীওয়ার্ড":"Job keywords",body:"<ul>"+list(r.keywordMatch)+"</ul>"},
  {title:bn?"যে অংশগুলো যোগ/উন্নত করবেন":"Missing sections",body:"<ul>"+list(r.missing)+"</ul>"},
  {title:bn?"ভুল সংশোধনের নমুনা — আগে ও পরে":"Fix examples — before & after",body:Array.isArray(r.rewrites)&&r.rewrites.length?r.rewrites.map(x=>'<div class="rewrite-example"><b>'+esc(x.section||"CV section")+'</b>'+(x.original?'<div class="rewrite-before"><small>'+(bn?"আগের লেখা":"BEFORE")+'</small><p>'+esc(x.original)+'</p></div>':'')+'<div class="rewrite-after"><small>'+(bn?"সংশোধিত লেখা":"AFTER — suggested version")+'</small><p>'+esc(x.suggestion||"")+'</p></div>'+(x.reason?'<p class="rewrite-reason">'+esc(x.reason)+'</p>':'')+'<button type="button" class="copy-suggestion" data-copy-text="'+esc(x.suggestion||"")+'">'+(bn?"সংশোধিত লেখা কপি করুন":"Copy suggested text")+'</button></div>').join(""):"<p>"+(bn?"AI কোনো নির্দিষ্ট বাক্য সংশোধনের নমুনা দেয়নি।":"No specific rewrite example was returned.")+"</p>"},
  {title:bn?"ধাপে ধাপে কীভাবে ঠিক করবেন":"How to fix each issue — step by step",body:Array.isArray(r.priorityFixes)&&r.priorityFixes.length?r.priorityFixes.map((x,i)=>'<div class="fix-step"><b>'+(i+1)+'. '+esc(x.issue||"Improvement")+'</b><span class="fix-priority">'+esc(x.priority||"recommended")+'</span><p>'+esc(x.action||"")+'</p></div>').join(""):"<p>"+(bn?"নির্দিষ্ট করণীয় পাওয়া যায়নি।":"No priority fixes were returned.")+"</p>"},
  {title:bn?"দক্ষতার প্রমাণ":"Skills evidence",body:"<ul>"+list(r.skillsEvidence)+"</ul>"},
  {title:bn?"ATS ঝুঁকি":"ATS parsing risks",body:"<ul>"+list(r.atsRisks)+"</ul>"},
  {title:bn?"ক্যারিয়ার পর্যায়":"Experience level",body:"<p>"+esc(r.experienceLevel||"Not determined")+"</p><p>"+esc(r.countryGuidance||"")+"</p>"}
 ];
 $("report").innerHTML='<div class="report-actions"><button type="button" class="secondary copy-report">'+(bn?"রিপোর্ট কপি করুন":"Copy report")+'</button></div>'+auditHtml+scoreCard+(jobCard?'<div class="metrics-grid">'+jobCard+'</div>':"")+'<div class="report-grid">'+cards.map((c,i)=>'<article class="'+(i===0?"summary-card":"")+'"><h3>'+c.title+'</h3>'+c.body+'</article>').join("")+'</div><p class="privacy">'+(bn?"গোপনীয়তা: বিশ্লেষণের জন্য CV-এর লেখা AI সার্ভারে পাঠানো হয়; ওয়েবসাইটে আপলোড করা ফাইল সংরক্ষণ করা হয় না।":"Privacy: extracted CV text is sent to the AI service for analysis; the uploaded file is not stored by this website.")+'</p>';
 $("results").classList.remove("hidden"); $("results").scrollIntoView({behavior:"smooth"});
}$("report").addEventListener("click",e=>{const btn=e.target.closest("[data-copy-text],.copy-report");if(!btn)return;copyText(btn.classList.contains("copy-report")?$("report").innerText:btn.getAttribute("data-copy-text"))});const text={en:{headline:'Make your CV <em>stand out.</em>',sub:'Upload your resume for clear, practical feedback.',upload:'Your resume',drop:'Choose or drop your CV here',side:'A clearer path to your next opportunity.',report:'Your CV review',analyze:'Check my CV →',empty:'Choose a PDF or DOCX file first.',large:'File must be 5 MB or smaller.',reading:'Reading your CV…',ready:'Basic review ready. AI review will be enabled after backend setup.',strength:'What looks good',issues:'Things to review',tips:'Suggestions',disclaimer:'This is a basic automated check, not a hiring decision.'},bn:{headline:'আপনার CV-কে <em>আরও আকর্ষণীয়</em> করুন।',sub:'CV আপলোড করুন এবং প্রয়োজনীয় পরামর্শ পান।',upload:'আপনার CV',drop:'CV বাছুন অথবা এখানে ছেড়ে দিন',side:'আপনার পরবর্তী সুযোগের পথে আরও এক ধাপ।',report:'আপনার CV পর্যালোচনা',analyze:'CV পরীক্ষা করুন →',empty:'প্রথমে PDF বা DOCX ফাইল বাছুন।',large:'ফাইল ৫ MB বা তার কম হতে হবে।',reading:'CV পড়া হচ্ছে…',ready:'প্রাথমিক পরীক্ষা সম্পন্ন। Backend যুক্ত হলে AI রিপোর্ট চালু হবে।',strength:'ভালো দিক',issues:'যেসব বিষয় দেখবেন',tips:'উন্নতির পরামর্শ',disclaimer:'এটি প্রাথমিক স্বয়ংক্রিয় পরীক্ষা, নিয়োগের সিদ্ধান্ত নয়।'}};let lang='en';let reportLang='en';function setLang(v){lang=v;const c=text[v];$('headline').innerHTML=c.headline;$('sub').textContent=c.sub;$('uploadTitle').textContent=c.upload;$('dropTitle').textContent=c.drop;$('sideTitle').textContent=c.side;$('reportTitle').textContent=c.report;$('analyze').textContent=c.analyze;document.documentElement.lang=v}$('uiLang').onchange=e=>{setLang(e.target.value);reportLang=e.target.value;$('reportLang').value=e.target.value};function acceptFile(file){if(!file){chosen=null;$('filename').textContent='';$('analyze').disabled=true;return}if(!/\.(pdf|docx)$/i.test(file.name)||file.size>5*1024*1024){$('status').textContent=file.size>5*1024*1024?text[lang].large:(reportLang==='bn'?'শুধু PDF বা DOCX ফাইল দিন।':'Please choose a PDF or DOCX file.');$('file').value='';$('filename').textContent='';chosen=null;$('analyze').disabled=true;return}chosen=file;$('filename').textContent='✓ '+file.name+' ('+(file.size/1024).toFixed(0)+' KB)';$('analyze').disabled=false;$('status').textContent=''}$('file').addEventListener('change',e=>acceptFile(e.target.files?.[0]));async function extract(f){if(f.name.toLowerCase().endsWith('.docx')){const x=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});return x.value}const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:await f.arrayBuffer()}).promise;let out=[];for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n),c=await p.getTextContent();out.push(c.items.map(i=>i.str).join(' '))}let extracted=out.join(' ').trim();if(extracted.length>=80)return extracted;const status=$('status');status.textContent=reportLang==='bn'?'স্ক্যান করা PDF শনাক্ত হয়েছে—ব্রাউজারে OCR চেষ্টা করা হচ্ছে।':'Scanned PDF detected — trying in-browser OCR.';const tess=await import('https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.esm.min.js');const worker=await tess.createWorker('eng+ben');try{const pages=[];for(let n=1;n<=Math.min(pdf.numPages,4);n++){const page=await pdf.getPage(n),viewport=page.getViewport({scale:1.5}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;const result=await worker.recognize(canvas);pages.push(result.data.text||'');canvas.width=canvas.height=0}return pages.join(' ')}finally{await worker.terminate()}}$('analyze').onclick=async()=>{if(!chosen){$('status').textContent=text[lang].empty;return}$('analyze').disabled=true;$('status').textContent=text[lang].reading;try{const raw=(await extract(chosen)).slice(0,25000);
if(!raw.trim()) throw new Error(reportLang==='bn'?'এই PDF/DOCX থেকে কোনো লেখা পাওয়া যায়নি। স্ক্যান করা PDF হলে OCR প্রয়োজন।':'No readable text found. Scanned PDFs need OCR.');
const localAudit=auditCV(raw,$("jobDescription")?.value||"");
if(API_URL){
 try{
  const response=await fetch(API_URL.replace(/\/$/,"")+"/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:raw,language:reportLang,jobDescription:$("jobDescription").value})});
  const payload=await response.json();
  if(!response.ok) throw new Error(payload.error || "AI review failed");
  showAIReport(payload, raw); $('status').textContent=reportLang==="bn"?"AI পর্যালোচনা সম্পন্ন।":"AI review complete."; return;
 }catch(aiError){
  $('status').textContent=(reportLang==="bn"?"AI সার্ভিস পাওয়া যায়নি; স্থানীয় পরীক্ষা দেখানো হচ্ছে। ":"AI service unavailable; showing local review. ")+aiError.message;
 }
}
const low=raw.toLowerCase();
const has=(re)=>re.test(low);
const sections=[
 {id:'contact',points:15,ok:has(/@|phone|mobile|email|contact|linkedin|github/),bn:'যোগাযোগের তথ্য',en:'Contact information',tipBn:'CV-এর শুরুতে পেশাদার ইমেইল, ফোন নম্বর এবং প্রাসঙ্গিক LinkedIn প্রোফাইল দিন।',tipEn:'Add a professional email, phone number and relevant LinkedIn profile near the top.'},
 {id:'summary',points:10,ok:has(/summary|profile|career objective|objective|professional summary|সারাংশ|ক্যারিয়ার লক্ষ্য/),bn:'পেশাগত সারাংশ',en:'Professional summary',tipBn:'২–৪ লাইনে আপনার অভিজ্ঞতা, মূল দক্ষতা এবং ক্যারিয়ার লক্ষ্য লিখুন।',tipEn:'Write a focused 2–4 line summary of your background, strongest skills and career direction.'},
 {id:'experience',points:20,ok:has(/experience|employment|work history|professional experience|অভিজ্ঞতা|কর্মজীবন/),bn:'কাজের অভিজ্ঞতা',en:'Work experience',tipBn:'প্রাসঙ্গিক চাকরি বা ইন্টার্নশিপ থাকলে পদ, প্রতিষ্ঠান, সময়কাল ও দায়িত্ব লিখুন। অভিজ্ঞতা না থাকলে মিথ্যা তথ্য যোগ করবেন না।',tipEn:'If applicable, add roles, employers, dates and responsibilities. Do not invent experience if you are a fresher.'},
 {id:'education',points:15,ok:has(/education|academic qualification|educational background|qualification|শিক্ষাগত যোগ্যতা|শিক্ষা/),bn:'শিক্ষাগত যোগ্যতা',en:'Education',tipBn:'ডিগ্রি, প্রতিষ্ঠান, পাসের বছর এবং প্রাসঙ্গিক ফলাফল পরিষ্কারভাবে লিখুন।',tipEn:'List your degree, institution, graduation year and relevant results clearly.'},
 {id:'skills',points:15,ok:has(/skills|technical skills|core competencies|দক্ষতা/),bn:'দক্ষতা',en:'Skills',tipBn:'চাকরির সঙ্গে সম্পর্কিত সফটওয়্যার, টেকনিক্যাল ও ভাষাগত দক্ষতা আলাদা করে সাজান।',tipEn:'Group job-relevant technical, software and language skills clearly.'},
 {id:'projects',points:10,ok:has(/projects|project experience|portfolio|প্রজেক্ট|প্রকল্প/),bn:'প্রজেক্ট/পোর্টফোলিও',en:'Projects / portfolio',tipBn:'নতুন প্রার্থী হলে ১–৩টি প্রাসঙ্গিক প্রজেক্ট, আপনার ভূমিকা ও ফলাফল যোগ করুন।',tipEn:'If you are early in your career, include 1–3 relevant projects, your role and outcomes.'},
 {id:'training',points:5,ok:has(/training|certification|certificate|course|প্রশিক্ষণ|সার্টিফিকেট/),bn:'প্রশিক্ষণ ও সার্টিফিকেট',en:'Training & certifications',tipBn:'প্রাসঙ্গিক প্রশিক্ষণ বা সার্টিফিকেটের নাম, প্রদানকারী এবং সাল দিন।',tipEn:'Add relevant training or certifications with provider and year.'}
];
const present=sections.filter(x=>x.ok),missing=sections.filter(x=>!x.ok);
const quantified=/\b\d+(?:[.,]\d+)?\s?(?:%|percent|৳|bdt|usd|k|m|years?|months?)?\b/i.test(raw);
const actionWords=/\b(led|built|managed|created|improved|developed|increased|reduced|organized|designed|প্রস্তুত|পরিচালনা|উন্নয়ন|বৃদ্ধি|কমিয়েছি)\b/i.test(raw);
const lengthOk=raw.trim().length>=900;
let score=present.reduce((n,x)=>n+x.points,0)+(quantified?5:0)+(lengthOk?5:0);
score=Math.max(20,Math.min(100,score));
const bn=reportLang==='bn';
const heading=bn?{good:'যা ভালো আছে',review:'যা উন্নত করা দরকার',tips:'আপনার জন্য পরামর্শ',checks:'আরও কিছু পর্যবেক্ষণ',structure:'CV-এর গঠন স্কোর'}:{good:'What is already included',review:'What needs attention',tips:'Practical suggestions',checks:'Additional observations',structure:'CV structure score'};
const list=arr=>arr.length?arr.map(x=>'<li>'+esc(x)+'</li>').join(''):'<li>'+ (bn?'এখানে উল্লেখযোগ্য সমস্যা পাওয়া যায়নি।':'No major gaps found here.')+'</li>';
const good=present.map(x=>bn?x.bn:x.en);
const gaps=missing.map(x=>bn?x.bn:x.en);
const tips=missing.slice(0,4).map(x=>bn?x.tipBn:x.tipEn);
if(!quantified)tips.push(bn?'সম্ভব হলে কাজের ফলাফল সংখ্যা দিয়ে দেখান—যেমন বিক্রি, সময় সাশ্রয়, প্রকল্পের পরিমাণ বা উন্নতির হার।':'Where possible, quantify outcomes—such as sales, time saved, project volume or percentage improvement.');
if(!actionWords)tips.push(bn?'দায়িত্ব বোঝাতে সক্রিয় ক্রিয়াপদ ব্যবহার করুন—যেমন পরিচালনা, তৈরি, উন্নয়ন বা সম্পন্ন।':'Use strong action verbs such as led, built, improved, delivered or managed.');
if(!lengthOk)tips.push(bn?'CV-তে প্রয়োজনীয় তথ্য যথেষ্ট আছে কি না দেখুন; শুধু শব্দ বাড়ানোর জন্য অপ্রাসঙ্গিক তথ্য যোগ করবেন না।':'Check whether key details are missing; do not add irrelevant content just to make the CV longer.');
const observations=[];
if(quantified)observations.push(bn?'কিছু পরিমাপযোগ্য সংখ্যা বা ফলাফল পাওয়া গেছে।':'Some measurable figures or outcomes were detected.');
else observations.push(bn?'পরিমাপযোগ্য ফলাফল স্পষ্টভাবে পাওয়া যায়নি।':'No clear measurable outcomes were detected.');
if(actionWords)observations.push(bn?'কিছু সক্রিয় ক্রিয়াপদ পাওয়া গেছে।':'Some action-oriented wording was detected.');
else observations.push(bn?'দায়িত্ব ও অর্জন বোঝাতে আরও শক্তিশালী ক্রিয়াপদ ব্যবহার করা যেতে পারে।':'Stronger action verbs could make responsibilities and achievements clearer.');
observations.push(bn?'এটি ফাইলের লেখার ভিত্তিতে স্বয়ংক্রিয় প্রাথমিক পর্যালোচনা; বানান, ব্যাকরণ বা নির্দিষ্ট চাকরির সঙ্গে মিল যাচাই করা হয়নি।':'This is an automated first-pass review of extracted text; spelling, grammar and job-specific fit have not been verified.');
const atsChecks=localAudit.checks.filter(x=>x.group==="ATS text"&&x.label!=="Visual layout inspection");const atsTotal=atsChecks.reduce((n,x)=>n+x.weight,0);const atsEarned=atsChecks.filter(x=>x.status==="pass").reduce((n,x)=>n+x.weight,0);const atsScore=Math.round(atsEarned/Math.max(1,atsTotal)*100);$('report').innerHTML='<div class="ats-score-card"><div><span class="metric-label">'+(bn?'ATS টেক্সট স্কোর':'ATS TEXT SCORE')+'</span><strong>'+atsScore+'<small>/100</small></strong></div><p>'+(bn?'লেখা ও স্ট্যান্ডার্ড শিরোনামের ভিত্তিতে আনুমানিক স্কোর; নকশা/কলাম/টেবিল যাচাই নয়।':'Estimated from extracted text and standard headings; visual layout, columns and tables are not verified.')+'</p></div><div class="score-panel"><div><span class="score-label">'+heading.structure+'</span><p class="score">'+score+'<small>/100</small></p></div><p class="score-note">'+(bn?'এটি শুধু CV-এর সাধারণ বিভাগ ও কিছু গঠনগত সংকেতের স্কোর—চাকরি পাওয়ার সম্ভাবনা নয়।':'This score reflects common sections and basic structure only—not your likelihood of getting hired.')+'</p></div><div class="report-grid"><article><h3>'+heading.good+'</h3><ul>'+list(good)+'</ul></article><article><h3>'+heading.review+'</h3><ul>'+list(gaps)+'</ul></article><article><h3>'+heading.tips+'</h3><ul>'+list(tips)+'</ul></article><article><h3>'+heading.checks+'</h3><ul>'+list(observations)+'</ul></article></div><p class="privacy">'+text[reportLang].disclaimer+'</p>';
$('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth'});$('status').textContent=bn?'প্রাথমিক CV পর্যালোচনা সম্পন্ন।':'Basic CV review complete.'}catch(e){$('status').textContent=e.message}finally{$('analyze').disabled=false}};$('downloadReport').onclick=()=>window.print();$('again').onclick=()=>{$('results').classList.add('hidden');$('file').value='';$('filename').textContent='';chosen=null;$('analyze').disabled=true;$('status').textContent='';window.scrollTo({top:0,behavior:'smooth'})};setLang('en');
$('reportLang').onchange=e=>{reportLang=e.target.value;};
const drop=$('drop');
['dragenter','dragover'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.add('is-dragging');}));
['dragleave','drop'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.remove('is-dragging');}));
drop.addEventListener('drop',e=>{const file=e.dataTransfer?.files?.[0];if(file)acceptFile(file);});