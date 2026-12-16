const $=id=>document.getElementById(id);let chosen=null;
// Add the deployed Cloudflare Worker URL here after backend deployment. Never put an API key here.
const API_URL = "https://global-cv-doctor-api.s17217269906.workers.dev";
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function showAIReport(r){
 const bn=reportLang==="bn";
 const list=(values)=>Array.isArray(values)&&values.length?values.map(x=>"<li>"+esc(typeof x==="string"?x:(x?.text||x?.suggestion||JSON.stringify(x)))+"</li>").join(""):"<li>"+(bn?"তথ্য পাওয়া যায়নি":"Not provided")+"</li>";
 const score=Math.max(0,Math.min(100,Math.round(Number(r.score)||0)));
 const jobValue=Number(r.jobMatch);
 const hasJob= r.jobMatch!==null && r.jobMatch!==undefined && r.jobMatch!=="";
 const jobCard=hasJob?'<article class="metric-card"><span class="metric-label">'+(bn?"চাকরির সঙ্গে মিল":"JOB MATCH")+'</span><strong>'+esc(Number.isFinite(jobValue)?Math.max(0,Math.min(100,Math.round(jobValue)))+"%":r.jobMatch)+'</strong><p>'+(bn?"প্রদত্ত চাকরির বিবরণের ভিত্তিতে আনুমানিক মিল":"Estimated match against the supplied job description")+'</p></article>':'';
 const scoreCard='<div class="score-panel"><div class="score-main"><span class="score-label">'+(bn?"AI CV স্কোর":"AI CV SCORE")+'</span><p class="score">'+score+'<small>/100</small></p><div class="score-track"><span style="width:'+score+'%"></span></div></div><p class="score-note">'+(bn?"এটি AI-ভিত্তিক CV পর্যালোচনা; চাকরি পাওয়ার নিশ্চয়তা বা নিয়োগের সিদ্ধান্ত নয়।":"AI-assisted CV feedback—not a hiring decision or a guarantee of employment.")+'</p></div>';
 const cards=[
  {title:bn?"সারাংশ":"Executive summary",body:"<p>"+esc(r.summary||"")+"</p>"},
  {title:bn?"ভালো দিক":"Strengths",body:"<ul>"+list(r.strengths)+"</ul>"},
  {title:bn?"যেসব সমস্যা ঠিক করবেন":"Issues to fix",body:"<ul>"+list(r.issues)+"</ul>"},
  {title:bn?"উন্নতির করণীয়":"Recommended improvements",body:"<ul>"+list(r.improvements)+"</ul>"},
  {title:bn?"ATS প্রস্তুতি":"ATS readiness",body:"<p>"+esc(r.ats||"")+"</p>"},
  {title:bn?"ভাষা ও ব্যাকরণ":"Writing & grammar",body:"<p>"+esc(r.grammar||"")+"</p>"},
  {title:bn?"চাকরির কীওয়ার্ড":"Job keywords",body:"<ul>"+list(r.keywordMatch)+"</ul>"},
  {title:bn?"যে অংশগুলো যোগ/উন্নত করবেন":"Missing sections",body:"<ul>"+list(r.missing)+"</ul>"},
  {title:bn?"উন্নত বাক্যের নমুনা":"Suggested rewrites",body:"<ul>"+list(Array.isArray(r.rewrites)?r.rewrites.map(x=>(x.section?x.section+": ":"")+(x.suggestion||"")):[])+"</ul>"}
 ];
 $("report").innerHTML=scoreCard+(jobCard?'<div class="metrics-grid">'+jobCard+'</div>':"")+'<div class="report-grid">'+cards.map((c,i)=>'<article class="'+(i===0?"summary-card":"")+'"><h3>'+c.title+'</h3>'+c.body+'</article>').join("")+'</div><p class="privacy">'+(bn?"গোপনীয়তা: বিশ্লেষণের জন্য CV-এর লেখা AI সার্ভারে পাঠানো হয়; ওয়েবসাইটে আপলোড করা ফাইল সংরক্ষণ করা হয় না।":"Privacy: extracted CV text is sent to the AI service for analysis; the uploaded file is not stored by this website.")+'</p>';
 $("results").classList.remove("hidden"); $("results").scrollIntoView({behavior:"smooth"});
}const text={en:{headline:'Make your CV <em>stand out.</em>',sub:'Upload your resume for clear, practical feedback.',upload:'Your resume',drop:'Choose or drop your CV here',side:'A clearer path to your next opportunity.',report:'Your CV review',analyze:'Check my CV →',empty:'Choose a PDF or DOCX file first.',large:'File must be 5 MB or smaller.',reading:'Reading your CV…',ready:'Basic review ready. AI review will be enabled after backend setup.',strength:'What looks good',issues:'Things to review',tips:'Suggestions',disclaimer:'This is a basic automated check, not a hiring decision.'},bn:{headline:'আপনার CV-কে <em>আরও আকর্ষণীয়</em> করুন।',sub:'CV আপলোড করুন এবং প্রয়োজনীয় পরামর্শ পান।',upload:'আপনার CV',drop:'CV বাছুন অথবা এখানে ছেড়ে দিন',side:'আপনার পরবর্তী সুযোগের পথে আরও এক ধাপ।',report:'আপনার CV পর্যালোচনা',analyze:'CV পরীক্ষা করুন →',empty:'প্রথমে PDF বা DOCX ফাইল বাছুন।',large:'ফাইল ৫ MB বা তার কম হতে হবে।',reading:'CV পড়া হচ্ছে…',ready:'প্রাথমিক পরীক্ষা সম্পন্ন। Backend যুক্ত হলে AI রিপোর্ট চালু হবে।',strength:'ভালো দিক',issues:'যেসব বিষয় দেখবেন',tips:'উন্নতির পরামর্শ',disclaimer:'এটি প্রাথমিক স্বয়ংক্রিয় পরীক্ষা, নিয়োগের সিদ্ধান্ত নয়।'}};let lang='en';let reportLang='en';function setLang(v){lang=v;const c=text[v];$('headline').innerHTML=c.headline;$('sub').textContent=c.sub;$('uploadTitle').textContent=c.upload;$('dropTitle').textContent=c.drop;$('sideTitle').textContent=c.side;$('reportTitle').textContent=c.report;$('analyze').textContent=c.analyze;document.documentElement.lang=v}$('uiLang').onchange=e=>{setLang(e.target.value);reportLang=e.target.value;$('reportLang').value=e.target.value};function acceptFile(file){if(!file){chosen=null;$('filename').textContent='';$('analyze').disabled=true;return}if(!/\.(pdf|docx)$/i.test(file.name)||file.size>5*1024*1024){$('status').textContent=file.size>5*1024*1024?text[lang].large:(reportLang==='bn'?'শুধু PDF বা DOCX ফাইল দিন।':'Please choose a PDF or DOCX file.');$('file').value='';$('filename').textContent='';chosen=null;$('analyze').disabled=true;return}chosen=file;$('filename').textContent='✓ '+file.name+' ('+(file.size/1024).toFixed(0)+' KB)';$('analyze').disabled=false;$('status').textContent=''}$('file').addEventListener('change',e=>acceptFile(e.target.files?.[0]));async function extract(f){if(f.name.toLowerCase().endsWith('.docx')){const x=await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()});return x.value}const pdfjs=await import('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs';const pdf=await pdfjs.getDocument({data:await f.arrayBuffer()}).promise;let out=[];for(let n=1;n<=pdf.numPages;n++){const p=await pdf.getPage(n),c=await p.getTextContent();out.push(c.items.map(i=>i.str).join(' '))}return out.join(' ')}$('analyze').onclick=async()=>{if(!chosen){$('status').textContent=text[lang].empty;return}$('analyze').disabled=true;$('status').textContent=text[lang].reading;try{const raw=(await extract(chosen)).slice(0,25000);
if(!raw.trim()) throw new Error(reportLang==='bn'?'এই PDF/DOCX থেকে কোনো লেখা পাওয়া যায়নি। স্ক্যান করা PDF হলে OCR প্রয়োজন।':'No readable text found. Scanned PDFs need OCR.');
if(API_URL){
 const response=await fetch(API_URL.replace(/\/$/,"")+"/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:raw,language:reportLang,jobDescription:$("jobDescription").value})});
 const payload=await response.json();
 if(!response.ok) throw new Error(payload.error || "AI review failed");
 showAIReport(payload); $('status').textContent=reportLang==="bn"?"AI পর্যালোচনা সম্পন্ন।":"AI review complete."; return;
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
$('report').innerHTML='<div class="score-panel"><div><span class="score-label">'+heading.structure+'</span><p class="score">'+score+'<small>/100</small></p></div><p class="score-note">'+(bn?'এটি শুধু CV-এর সাধারণ বিভাগ ও কিছু গঠনগত সংকেতের স্কোর—চাকরি পাওয়ার সম্ভাবনা নয়।':'This score reflects common sections and basic structure only—not your likelihood of getting hired.')+'</p></div><div class="report-grid"><article><h3>'+heading.good+'</h3><ul>'+list(good)+'</ul></article><article><h3>'+heading.review+'</h3><ul>'+list(gaps)+'</ul></article><article><h3>'+heading.tips+'</h3><ul>'+list(tips)+'</ul></article><article><h3>'+heading.checks+'</h3><ul>'+list(observations)+'</ul></article></div><p class="privacy">'+text[reportLang].disclaimer+'</p>';
$('results').classList.remove('hidden');$('results').scrollIntoView({behavior:'smooth'});$('status').textContent=bn?'প্রাথমিক CV পর্যালোচনা সম্পন্ন।':'Basic CV review complete.'}catch(e){$('status').textContent=e.message}finally{$('analyze').disabled=false}};$('downloadReport').onclick=()=>window.print();$('again').onclick=()=>{$('results').classList.add('hidden');$('file').value='';$('filename').textContent='';chosen=null;$('analyze').disabled=true;$('status').textContent='';window.scrollTo({top:0,behavior:'smooth'})};setLang('en');
$('reportLang').onchange=e=>{reportLang=e.target.value;};
const drop=$('drop');
['dragenter','dragover'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.add('is-dragging');}));
['dragleave','drop'].forEach(type=>drop.addEventListener(type,e=>{e.preventDefault();drop.classList.remove('is-dragging');}));
drop.addEventListener('drop',e=>{const file=e.dataTransfer?.files?.[0];if(file)acceptFile(file);});