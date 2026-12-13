// Evidence-first, deterministic scan. A text match is not a verified answer.
export const VERSION='evidence-scan/1';
export const PROFILES={"civic":[["eligibility","Who is eligible?","\\beligib(?:le|ility)\\b|\\bqualif(?:y|ies|ications)\\b|\\bwho can\\b|\\bmust be\\b|\\bresiden(?:t|ts|cy)\\b"],["requirements","What do I need?","\\brequired documents?\\b|\\bproof of\\b|\\bidentification\\b|\\bbring\\b|\\bdocuments? needed\\b"],["steps","How do I apply or complete the task?","\\bhow to (?:apply|register|request|submit|renew)\\b|\\b(?:apply|submit|complete|download|register|request|renew)\\b|\\bapplication form\\b"],["timing","When can I act?","\\bdeadline\\b|\\bdue (?:by|date)\\b|\\bno later than\\b|\\b(?:business|office) hours\\b|\\bwithin \\d+\\b"],["cost","What will it cost?","\\b(?:fee|fees|cost|payment|free|charge|charges)\\b|\\$\\s*\\d+"],["help","Where can I get help?","\\bcontact\\b|\\bcall\\b|\\bemail\\b|\\bphone\\b|\\bhelp desk\\b|\\bquestions\\b"],["next","What happens after I apply?","\\b(?:processing time|confirmation|status|approval|approved|decision|receive|notification|appeal|track)\\b"]],"election":[["registration","How do I register?","\\b(?:register to vote|voter registration|registration form|check.*registration|register online)\\b"],["eligibility","Who can vote?","\\b(?:eligib(?:le|ility)|qualifications|citizen(?:ship)?|18 years|residency|resident)\\b"],["deadlines","When are the deadlines?","\\b(?:deadline|deadlines|registration closes|last day|no later than|by election day|registration period)\\b"],["options","What are my voting options?","\\b(?:absentee|vote by mail|mail-in|early voting|advance voting|in-person voting)\\b"],["location","Where do I vote?","\\b(?:polling place|polling location|vote center|precinct|where to vote|find your poll)\\b"],["id","What identification do I need?","\\b(?:photo id|voter id|identification|proof of identity|acceptable id)\\b"],["ballot","What is on my ballot?","\\b(?:sample ballot|what.s on (?:my|your|the) ballot|ballot information|candidate list)\\b"],["access","What accessibility or language support exists?","\\b(?:accessible voting|accessibility|disabilit(?:y|ies)|language assistance|translation|assistance at the polls)\\b"],["help","Who can answer questions?","\\b(?:contact|election office|elections office|call|email|telephone|voter hotline)\\b"]]};
const clean=s=>String(s??'').replace(/\s+/g,' ').trim();
const safeURL=(href,base)=>{
 try{const url=new URL(href,base||undefined);return /^https?:$/.test(url.protocol)&&!url.username&&!url.password?url.href:null}catch{return null}
};
const LIMIT=750000;
export function validateSource(raw,mode){
 if(!Object.hasOwn(PROFILES,mode))throw Error('Unknown scan profile.');
 if(typeof raw!=='string'||raw.length>LIMIT)throw Error('Source must be text under 750,000 characters.');
 if(clean(raw).length<30)throw Error('Not enough readable source text. Paste a longer excerpt or try a different page.');
}
const HTML=/<(?:!doctype|html|body|main|article|section|div|p|h[1-6]|a|ul|ol|li|table|form|script|style)\b/i;
function excerpt(text,regex){
 const s=clean(text); const match=regex.exec(s);
 if(!match)return null;
 const i=match.index;
 const start=Math.max(0,i-85),end=Math.min(s.length,i+Math.max(100,match[0].length+90));
 return (start?'…':'')+s.slice(start,end)+(end<s.length?'…':'');
}
function unique(items,key){const seen=new Set();return items.filter(x=>{const k=key(x);if(seen.has(k))return false;seen.add(k);return true})}
export function scanEvidence(raw,{mode='civic',url='',capturedAt=new Date().toISOString(),document:doc=globalThis.document}={}){
 validateSource(raw,mode);
 let blocks=[],links=[],title='',structure=null,sourceKind='plain text';
 if(HTML.test(raw)&&doc?.createElement){
  sourceKind='HTML snapshot';
  const t=doc.createElement('template');t.innerHTML=raw;const root=t.content;
  title=clean(root.querySelector('title')?.textContent||root.querySelector('h1')?.textContent||'');
  root.querySelectorAll('script,style,template,noscript,iframe,svg,canvas,head,meta,link,base,[hidden],[aria-hidden="true"]').forEach(x=>x.remove());
  const main=root.querySelector('main,[role="main"],article')||root;
  const selector='h1,h2,h3,h4,h5,h6,p,li,dt,dd,td,th,summary,button,label';
  blocks=Array.from(main.querySelectorAll(selector)).filter(x=>!x.querySelector(selector)).map(x=>clean(x.textContent)).filter(Boolean);
  const text=clean(main.textContent);
  if(blocks.join(' ').length<text.length*0.4)blocks.push(...text.split(/(?<=[.!?])\s+/));
  if(!blocks.length)blocks=[text];
  links=unique(Array.from(root.querySelectorAll('a[href]')).map(a=>({label:clean(a.textContent||a.getAttribute('aria-label')||a.getAttribute('title')).slice(0,160),url:safeURL(a.getAttribute('href'),url)})).filter(x=>x.url&&x.label),x=>x.url+'|'+x.label).slice(0,150);
  const hs=Array.from(main.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(x=>Number(x.tagName[1]));
  const labelIds=new Set(Array.from(root.querySelectorAll('label[for]')).map(x=>x.getAttribute('for')));
  const inputs=Array.from(main.querySelectorAll('input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]),select,textarea'));
  structure={
   headings:hs.length, h1:hs.filter(x=>x===1).length, headingJumps:hs.slice(1).filter((x,i)=>x>hs[i]+1).length,
   images:main.querySelectorAll('img').length, missingAlt:main.querySelectorAll('img:not([alt])').length,
   controls:inputs.length, unlabeled:inputs.filter(x=>!x.getAttribute('aria-label')&&!x.getAttribute('aria-labelledby')&&!x.closest('label')&&!(x.id&&labelIds.has(x.id))).length,
   vagueLinks:links.filter(x=>/^(?:click here|here|read more|learn more|more|details)$/i.test(x.label)).length
  };
 }else blocks=raw.split(/\n+|(?<=[.!?])\s+/).map(clean).filter(Boolean);
 blocks=unique(blocks.filter(Boolean),x=>x).slice(0,3000);
 const text=clean(blocks.join(' '));
 if(text.length<30)throw Error('No usable text found. This page may require JavaScript. Copy its visible text instead.');
 const questions=PROFILES[mode].map(([id,label,pattern])=>{
   const re=new RegExp(pattern,'i');
   const evidence=unique(blocks.map(x=>excerpt(x,re)).filter(Boolean),x=>x).sort((a,b)=>b.length-a.length).slice(0,3);
   const matchingLinks=links.filter(x=>re.test(x.label)||re.test(decodeURIComponentSafe(x.url))).slice(0,4);
   return {id,label,status:evidence.length?'Text match':matchingLinks.length?'Link only':'Not found',evidence,links:matchingLinks};
 });
 const datePattern=/\b(?:(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\.?|Feb\.?|Mar\.?|Apr\.?|Jun\.?|Jul\.?|Aug\.?|Sep\.?|Oct\.?|Nov\.?|Dec\.?)\s+\d{1,2}(?:,\s*\d{4})?|\d{1,2}\/\d{1,2}\/\d{2,4}|\d{4}-\d{2}-\d{2})\b/i;
 const dateMentions=unique(blocks.map(x=>excerpt(x,datePattern)).filter(Boolean),x=>x).slice(0,12);
 const contactPattern=/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|\b(?:\+?1[- .]?)?\(?\d{3}\)?[- .]\d{3}[- .]\d{4}\b/i;
 const contacts=unique(blocks.map(x=>excerpt(x,contactPattern)).filter(Boolean),x=>x).slice(0,8);
 const words=text.match(/\b[\w’'-]+\b/g)||[];
 const issues=[];
 if(structure){
  if(structure.missingAlt)issues.push({priority:'Check',text:structure.missingAlt+' image(s) without an alt attribute. Inspect whether meaningful images have appropriate alternatives.'});
  if(structure.unlabeled)issues.push({priority:'Check',text:structure.unlabeled+' input(s) have no obvious accessible label. Inspect them in the live page.'});
  if(structure.headingJumps)issues.push({priority:'Check',text:structure.headingJumps+' heading-level jump(s) in the main content.'});
  if(structure.h1===0)issues.push({priority:'Check',text:'No H1 detected in the main content.'});
  if(structure.vagueLinks)issues.push({priority:'Check',text:structure.vagueLinks+' generic link label(s), such as “click here”.'});
 }
 const long=blocks.filter(x=>x.split(/\s+/).length>120).length;
 if(long)issues.push({priority:'Check',text:long+' long content block(s) over 120 words. Review for scanability.'});
 const missing=questions.filter(x=>x.status==='Not found').length;
 if(missing)issues.push({priority:'Review',text:missing+' common question(s) had no matching text or link on this page. Check whether the information belongs on the page or is available elsewhere.'});
 return {version:VERSION,mode,url:safeURL(url)||'',title:title||'Untitled source',capturedAt,sourceKind,wordCount:words.length,structure,questions,dateMentions,contacts,issues,links,coverage:{text:questions.filter(x=>x.status==='Text match').length,links:questions.filter(x=>x.status==='Link only').length,missing,total:questions.length}};
}
function decodeURIComponentSafe(x){try{return decodeURIComponent(x)}catch{return x}}
// Follow only a bounded set of relevant, public government links, never sign-in or form submissions.
export function relatedPages(scan,limit=2){
 const canonical=value=>{try{const u=new URL(value);u.hash='';return u.href}catch{return ''}};
 const root=canonical(scan.url),seen=new Set([root]),rank=new Map();
 for(const q of scan.questions){
  for(const link of q.links){
   const href=canonical(link.url);if(!href||seen.has(href))continue;
   const u=new URL(href);
   if(u.protocol!=='https:'||u.username||u.password||u.port&&u.port!=='443'||!(/\.gov$/i.test(u.hostname)||/\.[a-z]{2}\.us$/i.test(u.hostname))||
      /\.(?:pdf|zip|docx?|xlsx?|png|jpe?g|ics|csv)$/i.test(u.pathname)||/(?:^|\/)(?:login|signin|sign-in|logout|account|checkout|submit)(?:\/|$)/i.test(u.pathname))continue;
   const weight=q.status==='Not found'?4:q.status==='Link only'?3:1;
   const prior=rank.get(href)||{url:href,label:link.label,weight:0};
   prior.weight+=weight;rank.set(href,prior);
  }
 }
 return [...rank.values()].sort((a,b)=>b.weight-a.weight||a.url.localeCompare(b.url)).slice(0,Math.max(0,Math.min(2,limit)));
}
export function combineScans(root,others=[],failed=[]){
 const sources=[root,...others].map((s,i)=>({id:i+1,title:s.title,url:s.url,capturedAt:s.capturedAt,sha256:s.sha256||null,sourceKind:s.sourceKind}));
 const scans=[root,...others];
 const questions=root.questions.map(q=>{
  const citations=unique(scans.flatMap((s,i)=>{const item=s.questions.find(x=>x.id===q.id);return (item?.evidence||[]).map(text=>({text,source:i+1,url:s.url,title:s.title,capturedAt:s.capturedAt}));}),x=>x.text+'|'+x.source).slice(0,6);
  const links=unique(scans.flatMap(s=>s.questions.find(x=>x.id===q.id)?.links||[]),x=>x.url+'|'+x.label).slice(0,6);
  return {...q,status:citations.length?'Text match':links.length?'Link only':'Not found',evidence:citations.map(x=>x.text),citations,links};
 });
 const coverage={text:questions.filter(x=>x.status==='Text match').length,links:questions.filter(x=>x.status==='Link only').length,missing:questions.filter(x=>x.status==='Not found').length,total:questions.length};
 const mentions=key=>unique(scans.flatMap((s,i)=>s[key].map(text=>({text,source:i+1,url:s.url,title:s.title}))),x=>x.text+'|'+x.source).slice(0,20);
 const dateCitations=mentions('dateMentions'),contactCitations=mentions('contacts');
 const issues=scans.flatMap((s,i)=>s.issues.filter(x=>!x.text.includes('common question(s)')).map(x=>({...x,source:i+1,text:(scans.length>1?'Source '+(i+1)+': ':'')+x.text})));
 if(coverage.missing)issues.push({priority:'Review',text:coverage.missing+' common question(s) had no matching text or links across the scanned sources. Other pages may contain the information.'});
 return {...root,sources,questions,coverage,wordCount:scans.reduce((n,s)=>n+s.wordCount,0),dateCitations,contactCitations,dateMentions:dateCitations.map(x=>x.text+' [Source '+x.source+']'),contacts:contactCitations.map(x=>x.text+' [Source '+x.source+']'),issues,links:unique(scans.flatMap(s=>s.links),x=>x.url+'|'+x.label).slice(0,200),failed};
}
export async function fingerprint(text){
 try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}catch{return null}
}
export function report(scan){
 const lines=['# '+(scan.mode==='election'?'FirstVote Index':'Civic Optics')+' — source evidence report','',
  'Source: '+(scan.url||'User-supplied text; no URL recorded'),'Title: '+scan.title,'Captured: '+scan.capturedAt,
  'Method: '+scan.version+' ('+scan.sourceKind+')','SHA-256: '+(scan.sha256||'Unavailable'),'',
  'Coverage: '+scan.coverage.text+' text matches, '+scan.coverage.links+' link-only matches, '+scan.coverage.missing+' not found; '+scan.coverage.total+' questions.','',
  'These are keyword-based evidence matches across the captured pages, not verified answers or official voting advice. No accessibility or legal certification is implied.',''];
 if(scan.sources){lines.push('## Source register');for(const s of scan.sources)lines.push('- ['+s.id+'] '+s.title+' — '+(s.url||'User-supplied or fictional source')+'; captured '+s.capturedAt+'; SHA-256 '+(s.sha256||'Unavailable'));lines.push('');if(scan.failed?.length){lines.push('Related pages not retrieved: '+scan.failed.map(x=>x.url+' ('+x.error+')').join('; '),'')}}
 for(const q of scan.questions){lines.push('## '+q.label,'Status: '+q.status);if(q.citations){for(const e of q.citations)lines.push('> '+e.text.replace(/\n/g,' ')+' [Source '+e.source+']')}else{for(const e of q.evidence)lines.push('> '+e.replace(/\n/g,' '))}for(const link of q.links)lines.push('- '+link.label+': '+link.url);lines.push('')}
 lines.push('## Date mentions (not verified deadlines)',...(scan.dateMentions.length?scan.dateMentions:['No recognizable date strings found.']),'','## Contact mentions',...(scan.contacts.length?scan.contacts:['No contact strings detected.']),'','## Review priorities',...scan.issues.map(x=>'- '+x.text),'','Generated from a bounded scan of up to three pages. Review the original source and linked pages before drawing conclusions.');
 return lines.join('\n')+'\n';
}
