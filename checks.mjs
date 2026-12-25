// COP-2: every automated check, as pure functions over a parsed document.
// Runs in the browser (DOMParser) and in Node (linkedom). The same page and date always give the same result.
export const VERSION='COP-2';
export const CRITERIA=[
 {id:'legibility',name:'Legibility',weight:20,ask:'Can everyone see and read it?'},
 {id:'understandability',name:'Understandability',weight:30,ask:'Does it make sense the first time?'},
 {id:'navigability',name:'Navigability',weight:20,ask:'Can people find their way?'},
 {id:'currency',name:'Currency',weight:15,ask:'Is it up to date?'},
 {id:'actionability',name:'Actionability',weight:15,ask:'Can people do the thing?'}
];
export const LEVELS={3:'Fix first',2:'Fix soon',1:'Polish'},ORDER=[LEVELS[3],LEVELS[2],LEVELS[1]];

export const clean=s=>String(s??'').replace(/[\u200b\u00ad\ufeff]/g,'').replace(/\s+/g,' ').trim();
export const cut=(s,n=180)=>{s=clean(s);return s.length>n?s.slice(0,n-1).replace(/\s\S*$/,'')+'…':s};
const INLINE=/^(?:A|ABBR|B|BDI|CITE|CODE|EM|FONT|I|KBD|LABEL|MARK|SMALL|SPAN|STRONG|SUB|SUP|TIME|U)$/i;
const SILENT=/^(?:SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG|IFRAME|OBJECT|SELECT)$/i;
export function textOf(node){
 let s='';
 for(const n of node.childNodes||[]){
  if(n.nodeType===3)s+=n.nodeValue;
  else if(n.nodeType===1&&!SILENT.test(n.tagName)){if(/^BR$/i.test(n.tagName)){s+=' ';continue}const t=textOf(n);s+=INLINE.test(n.tagName)?t:' '+t+' '}
 }
 return s;
}
const all=(root,q)=>Array.from(root.querySelectorAll(q));
const attr=(e,n)=>e.getAttribute(n);
const up=(e,q)=>{for(let p=e;p&&p.nodeType===1;p=p.parentElement)if(p.matches(q))return p;return null};
const hidden=e=>!!up(e,'[hidden],[aria-hidden="true"],template,noscript');
export function absolute(href,base){try{const u=new URL(String(href).trim(),base);return /^https?:$/.test(u.protocol)?u.href:null}catch{return null}}
export const words=s=>(s.match(/[A-Za-z0-9’'$%-]*[A-Za-z0-9][A-Za-z0-9’'$%-]*/g)||[]);
export function syllables(w){
 w=w.toLowerCase().replace(/[^a-z]/g,'');if(w.length<=3)return 1;
 w=w.replace(/(?:[^laeiouy]es|[^laeiouytd]ed|[^laeiouy]e)$/,m=>m[0]).replace(/^y/,'');
 return Math.max(1,(w.match(/[aeiouy]{1,2}/g)||[]).length);
}
/* Flesch-Kincaid grade of a list of sentences. */
export const gradeOf=s=>{const w=s.flatMap(words);return Math.max(1,.39*w.length/s.length+11.8*w.reduce((n,x)=>n+syllables(x),0)/w.length-15.59)};
const ABBR=/\b(?:Mr|Mrs|Ms|Dr|St|Ave|Rd|Blvd|Hwy|No|Nos|Sec|Ga|Fla|Inc|Dept|Ext|Rm|Ste|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec|vs|etc|a\.m|p\.m|U\.S|e\.g|i\.e)\.$/i;
export function sentences(text){
 const out=[];let cur='';
 for(const part of clean(text).split(/(?<=[.!?])\s+/)){cur=cur?cur+' '+part:part;if(!ABBR.test(cur)&&!/\b[A-Z]\.$/.test(cur)){out.push(cur);cur=''}}
 if(cur)out.push(cur);return out;
}
const MONTH='Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sept?(?:ember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?';
export function dates(text){
 const out=[],add=(y,m,d)=>{const t=new Date(Date.UTC(y,m,d));if(t.getUTCMonth()===m)out.push(t.toISOString().slice(0,10))};
 for(const m of text.matchAll(new RegExp('\\b('+MONTH+')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)\\b','gi')))add(+m[3],'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(m[1].slice(0,3).toLowerCase())/3,+m[2]);
 for(const m of text.matchAll(/\b(\d{1,2})[/-](\d{1,2})[/-](20\d\d)\b/g))if(+m[1]>=1&&+m[1]<=12)add(+m[3],m[1]-1,+m[2]);
 return out;
}
export const PHONE=/(?:\(\d{3}\)|(?<![\d-])\d{3})[\s.\-\u2010-\u2015]{0,3}\d{3}[\s.\-\u2010-\u2015]{1,3}\d{4}(?!\d)|\b1?-?8[0-9]{2}-[A-Z][A-Z0-9-]{5,}\b/g;
const EMAIL=/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

/* What a page needs before it can be checked: its main text, links, headings and images. */
export function read(doc,url){
 const base=absolute(doc.querySelector('base[href]')?.getAttribute('href')||'',url)||url,body=doc.querySelector('body')||doc.documentElement;
 const main=doc.querySelector('main,[role="main"]'),enough=main&&clean(textOf(main)).length>200,root=enough?main:body;
 const FURNITURE=enough?'nav,[role="navigation"],script,style,template,noscript':'nav,header,footer,aside,[role="navigation"],[role="banner"],[role="contentinfo"],script,style,template,noscript';
 const content=e=>!up(e,FURNITURE)&&!hidden(e);
 const blocks=[],seen=new Set();
 for(const e of all(root,'h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,blockquote,summary,caption,div,address,legend')){
  if(all(e,'h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,div,blockquote,table,ul,ol').length||!content(e))continue;
  const text=clean(textOf(e));if(text.length<2||seen.has(text))continue;seen.add(text);
  const a=all(e,'a').reduce((n,x)=>n+clean(textOf(x)).length,0);
  blocks.push({text,el:e,heading:/^H[1-6]$/i.test(e.tagName),cell:/^T[DH]$/i.test(e.tagName),linkish:a>text.length*.7,list:/^LI$/i.test(e.tagName)});
 }
 const links=[];
 for(const e of all(body,'a[href]')){
  if(hidden(e))continue;const href=attr(e,'href').trim(),img=all(e,'img[alt]').map(i=>attr(i,'alt')).join(' ');
  const own=clean(textOf(e)),name=own||clean(attr(e,'aria-label'))||clean(img)||clean(attr(e,'title'))||clean(all(e,'svg title').map(t=>t.textContent).join(' '));
  links.push({name,aria:clean(attr(e,'aria-label')),href,url:absolute(href,base)?.replace(/#.*$/,'')||null,content:!!up(e,'body')&&content(e)&&(!enough||!!up(e,'main,[role="main"]'))});
 }
 const headings=all(body,'h1,h2,h3,h4,h5,h6').filter(h=>!hidden(h)).map(h=>({level:+h.tagName[1],text:clean(textOf(h))||clean(all(h,'img[alt]').map(i=>attr(i,'alt')).join(' '))})).filter(h=>h.text);
 const prose=blocks.filter(b=>!b.heading&&!b.linkish&&!b.cell).map(b=>b.text),plain=blocks.map(b=>b.text).join('\n'),everything=clean(textOf(body));
 return {doc,url,base,body,root,enough,content,blocks,links,headings,prose,plain,everything,title:clean(doc.querySelector('title')?.textContent),wordCount:words(plain).length};
}

/* The questions a resident arrives with. An answer is a sentence on the page, shown so a person can judge it. */
const MONTHS='(?:january|february|march|april|may|june|july|august|september|october|november|december)',N='(?:\\d+|one|two|three|four|five|six|seven|eight|ten|twelve|thirty|sixty|ninety)',SPAN=N+'(?:\\s?(?:-|–|to|or)\\s?'+N+')? ?(?:\\(\\d+\\) )?(?:business |working |calendar )?(?:minutes?|hours?|days?|weeks?|months?)';
const rx=s=>new RegExp(s,'i');
const DOCS='(?:documents?|documentation|proof|identification|photo i\\.?d|i\\.?d\\.?|cop(?:y|ies)|licen[cs]e|statements?|receipts?|site plans?|plans|certificates?|social security|birth certificate|passport|paperwork|(?:completed|signed) \\w+ ?(?:form|application)?)\\b';
export const QUESTIONS=[
 {id:'who',criterion:'understandability',q:'Who can use this?',fix:'Say who qualifies in the first few lines, such as “You can apply if you live in the city and rent your home.”',
  strong:rx('\\b(?:(?:to (?:be eligible|qualify|register|apply|vote)[^.]{0,40},? (?:you|applicants?|an? \\w+) must)|you (?:are eligible|qualify|(?:can|may) (?:apply|register|use|request|get)\\b[^.]{0,60}\\bif)|(?:you|applicants?|residents|claimants|owners?) must (?:be|live|own|have (?:been|worked|lived)|reside)|must be (?:a|an|at least|\\d+|registered|resident)|open to (?:all|any|residents|the public)|who (?:is eligible|qualifies|can (?:apply|register|use|vote)|must (?:apply|register|file)|needs (?:a|to)))'),
  re:rx('\\b(?:eligib(?:le (?:to|for|if)|ility (?:requirements|is|for|criteria))|qualif(?:y|ies) (?:for|if|as|based)|qualifications (?:to|for)|required (?:for|of) (?:all|any)|available to (?:all|any|residents?|people|\\w+ (?:who|owners|residents)))')},
 {id:'bring',criterion:'understandability',q:'What do I need to have ready?',fix:'List the documents or details people need before they start.',
  strong:rx('\\b(?:(?:bring|present|gather|upload|attach|enclose)\\b[^.]{0,80}\\b'+DOCS+'|you(?:’|\'| wi)ll need(?! to (?!bring|provide|show|submit|have|present))[^.]{0,80}\\b(?:'+DOCS+'|information|number|address)|(?:required|supporting|necessary|acceptable) (?:documents?|documentation|items|materials|paperwork)|(?:documents?|items) (?:you(?:’|\'| wi)?(?:ll)? need|needed|required)|what (?:to bring|you(?:’|\'| wi)?(?:ll)? need)|proof of \\w+ (?:is|are) (?:required|needed))'),
  re:rx('\\b(?:(?:provide|submit|include|show|send|remit)\\b[^.]{0,60}\\b'+DOCS+'|must (?:have|include|provide|show)\\b[^.]{0,60}\\b(?:'+DOCS+'|valid \\w+))')},
 {id:'cost',criterion:'understandability',q:'What does it cost?',fix:'State the fee, or say it is free. Say how people can pay.',
  strong:/\$\s?\d/,not:/penalt|fines?\b|discount|waive[dr]?|\b(?:m|b)illion|budget|allocat|contracts?\b|funding/i,re:/\b(?:(?:it|this|\w+ (?:service|program|class|card|application|copy|copies)) (?:is|are) free\b(?!,)|free of charge|(?:at |there is )?no (?:cost|charge|fee)\b|(?:reduced|application|filing|permit|processing|flat|annual|late|license) fees?\b|fees? (?:is|are|of|schedule|may|will)|free (?:to|for) (?:all|any|residents|use|you|the public))/i},
 {id:'when',criterion:'actionability',q:'When do I need to act?',fix:'Give the deadline with a full date, or say “You can apply at any time.”',
  strong:rx('\\b(?:deadlines?\\b[^.]{0,60}(?:\\d|'+MONTHS+')|(?:due|by|before|no later than|until|through|postmarked by) (?:on |by )?(?:\\w+day,? )?(?:'+MONTHS+' \\d{1,2}(?!\\d)|\\d{1,2}/\\d|the (?:\\d+\\w\\w|first|last|end|close)|noon|midnight)|(?:must|should|need to|have to|has to|required to)\\b[^.]{0,120}\\b(?:within|at least|no (?:later|more) than) '+SPAN+'|within '+SPAN+' (?:of|after|from)|(?:apply|register|renew|file|submit)\\b[^.]{0,40}at any time|year[- ]round|'+SPAN+' (?:before|prior to|in advance))'),
  re:rx('\\b(?:deadline (?:is|to|for)|due (?:dates? (?:is|are)|every|each)|expires? (?:on|after|every|in)|(?:every|each) (?:year|month|quarter|two years)|applications? (?:are|is) (?:accepted|open)|renew(?:ed|al)? (?:annually|every))\\b'),not:/you will (?:find out|hear|receive)|not receive|not (?:hear|heard)|\bmeet(?:s|ings?)?\b|hearings\b/i},
 {id:'how',criterion:'actionability',q:'How do I start?',fix:'Put the first step near the top as a link or button that says what it does, such as “Apply for a permit.”',
  strong:rx('\\b(?:(?:apply|register|submit|pay|request|enroll|renew|file|schedule|sign up|order|report)\\b[^.]{0,60}\\b(?:online|in person|by (?:mail|phone|email)|at (?:the|our|any|your)|through (?:the|our)|using (?:the|our)|website|portal)|^to (?:apply|register|request|enroll|renew|get started|begin|start|report|file|pay|obtain|get|schedule)\\b|step (?:1|one)\\b|(?:complete|fill out|download)\\b[^.]{0,50}\\b(?:form|application))'),
  re:rx('\\b(?:how to (?:apply|register|get|request|file|renew|pay|start|enroll|report|obtain|vote|submit|schedule)|(?:call|visit|contact|email|stop by)\\b[^.]{0,60}\\bto (?:apply|register|request|schedule|report|make|set up|start))\\b')},
 {id:'long',criterion:'actionability',q:'How long will it take?',fix:'Say how long a decision or delivery usually takes.',
  strong:rx('\\b(?:(?:takes?|allow)(?: [\\w’\']+){0,4} '+SPAN+'|(?:process(?:ed|ing)?|review(?:ed)?|issued|receive|respond(?:ed)?|response|mailed|ready|arrive|decision|approved|notif(?:y|ied)|hear (?:back|from))\\b[^.]{0,70}\\b'+SPAN+'|'+SPAN+' (?:for|to) (?:process|review|receive|approv|complete|hear|arrive)\\w*|processing times?|turnaround|same[- ]day (?:service|processing|issuance|approval))'),not:/education|driving|training|course|experience|must (?:receive|be)|years? old|attend|per week|in place|days or (?:less|fewer|more)/i},
 {id:'ask',criterion:'actionability',q:'Who can I ask?',fix:'Put a phone number and email for this service on the page itself, with hours.',contact:true},
 {id:'problem',criterion:'actionability',q:'What if I am turned down or something goes wrong?',fix:'Explain how to appeal, correct a mistake or get help, and how long people have.',
  strong:/\b(?:(?:can|may|must|to|file|submit|request|right|your|an) (?:[\w’']+ ){0,4}appeal\b|(?:is|are|was|were|be|been) (?:denied|rejected|declined|disapproved)|reconsideration|if you disagree|request a hearing)\b/i,
  re:/\b(?:denial|dispute|complaints?|grievance|incomplete applications?|if (?:you (?:miss|lose|lost|can ?not|can(?:’|')t|are unable|make a mistake|have (?:a problem|trouble))|(?:your|the) \w+ (?:is|was|are) (?:not|lost|late|incorrect|incomplete|stolen|damaged))|late fees?|penalt(?:y|ies)|troubleshoot\w*)\b/i}
];
const BOAST=/\b(?:mission|vision|our goal|committed to|dedicated to|strives?|responsible for)\b/i;
const SERVICE=/\b(?:appl(?:y|ication|icant)s?|permits?|licen[cs](?:e|es|ing)|register|registration|renew\w*|enroll\w*|benefits?|assistance|request|pay(?:ment)?s?|bill|reservations?|sign up|file (?:a|an|for|your)|claims?|exemptions?|vot(?:e|ing|er)|absentee|passport|certificate|voucher|inspections?)\b/i;
export function pageKind(p){
 const head=[p.title,...p.headings.filter(h=>h.level===1).map(h=>h.text)].join(' ');
 const hits=(p.plain.match(new RegExp(SERVICE.source,'gi'))||[]).length,linky=p.blocks.length?p.blocks.filter(b=>b.linkish).length/p.blocks.length:0;
 if(/\b(?:news|minutes|agendas?|press release|calendar|directory|staff|biograph|history|about|careers?|jobs)\b/i.test(head))return 'information';
 if(p.url&&/^https?:\/\/[^/]+\/?$/.test(p.url)||(p.wordCount<180&&QUESTIONS.filter(q=>q.strong&&p.prose.some(t=>q.strong.test(t))).length<3)||linky>.6&&p.wordCount<600)return p.wordCount<180&&linky<.4&&!SERVICE.test(head)?'information':'directory';
 return SERVICE.test(head)&&hits>=3||hits>=8?'service':'information';
}
export const KINDS={service:'a service page',information:'an information page',directory:'a page of links'};
function answers(p,kind,today){
 const gone=s=>{const d=dates(s);return d.length>0&&d.every(v=>iso(v)<iso(today)-day)};
 return QUESTIONS.map(q=>{
  if(q.contact){
   const local=p.plain.match(PHONE)?.[0]||p.plain.match(EMAIL)?.[0]||clean((p.links.find(l=>l.content&&/^(?:tel|mailto):/i.test(l.href))||{}).href?.replace(/^\w+:/,'').replace(/\?.*/,''));
   const any=local||p.everything.match(PHONE)?.[0]||p.everything.match(EMAIL)?.[0],link=any?null:p.links.find(l=>/^(?:contact(?: us| the .+)?|call us|get help|help(?: center)?|customer service)$/i.test(l.name));
   return {id:q.id,q:q.q,criterion:q.criterion,fix:q.fix,expected:true,found:!!(any||link),quote:any?clean(any)+(local?'':' (in the site header or footer)'):link?`A “${link.name}” link`:null};
  }
  let best=null;
  for(const re of [q.strong,q.re]){if(best||!re)continue;for(const b of p.blocks){if(b.heading||b.linkish)continue;const s=sentences(b.text).find(s=>s.length>14&&(re===q.strong||words(s).length>4)&&re.test(s)&&!BOAST.test(s)&&(q.id==='how'||!/\?$|^(?:find|learn|view|access|see|read|explore|browse|discover|get (?:information|help))\b/i.test(s))&&!q.not?.test(s)&&!(q.id==='when'&&gone(s)));if(s){best=s;break}}}
  if(!best&&q.id==='how'){const l=p.links.find(l=>l.content&&ACTION.test(l.name)&&!/^(?:view|find|search|check|get|look|contact|track)\b/i.test(l.name));if(l)best=l.name}
  return {id:q.id,q:q.q,criterion:q.criterion,fix:q.fix,expected:kind==='service',found:!!best,quote:best?cut(best,220):null};
 });
}

const ACTION=/^(?:click here to |online )?(?:apply|register|pay|request|start|schedule|submit|renew|report|sign up|file|book|order|enroll|check|find|get|download|reserve|track|view|complete|make|buy|search|look ?up|contact)\b/i;
export const GENERIC=/^(?:click(?: here)?|here|read more|more|more info(?:rmation)?|learn more|link|this(?: page| link)?|details|view|download|go|continue|see more|info|website|pdf|form)[.!:»>]*$/i;
export const PLAIN={'in accordance with':'under','pursuant to':'under','in order to':'to','prior to':'before','subsequent to':'after','in the event that':'if','in the event of':'if there is','with respect to':'about','in regard to':'about','with regard to':'about','for the purpose of':'to','at the present time':'now','at this time':'now','due to the fact that':'because','in lieu of':'instead of','notwithstanding':'despite','commence':'start','commencing':'starting','terminate':'end','remit':'pay or send','remittance':'payment','utilize':'use','utilization':'use','facilitate':'help','endeavor':'try','ascertain':'find out','expeditiously':'quickly','heretofore':'until now','hereinafter':'from here on','herein':'here','thereof':'of it','therein':'in it','thereafter':'after that','aforementioned':'this','forthwith':'right away','shall':'must','obtain':'get','necessitate':'need','promulgate':'issue','adjudicate':'decide','adjudication':'decision','remuneration':'pay','domicile':'home','applicant shall':'you must','failure to comply':'if you do not','set forth':'given','per annum':'a year','delinquent':'overdue','ingress and egress':'entry and exit','abutting':'next to','appurtenant':'attached to','duly':'','ad valorem':'based on value','pro rata':'in proportion','conveyance':'transfer','encumbrance':'claim on the property','lessee':'renter','lessor':'landlord'};
export const PLAIN_RE=new RegExp('\\b('+Object.keys(PLAIN).sort((a,b)=>b.length-a.length).join('|')+')\\b','gi');
const KNOWN=new Set('USA US ADA PDF FAQ FAQS HTML ZIP PIN SSN IRS DMV FBI CEO TTY TDD EST EDT PST CST MST NW NE SW SE PO ATM GPS CPR AED USPS HOV TBD RSVP COVID VIN URL WIC HUD FEMA EPA CDC FDA OSHA SNAP LLC INC DBA BLVD AVE STE HWY FAX TEL USDA NASA AIDS HIV DUI DWI CDL REAL NOTE OPEN FREE NEW THE AND FOR YOU ARE NOT MUST ALL ANY MON TUE WED THU FRI SAT SUN JAN FEB MAR APR MAY JUN JUL AUG SEP SEPT OCT NOV DEC'.split(' '));
const FUTURE=/\b(?:will (?:be|begin|open|close|end|meet|take|start|hold)|deadline|due|upcoming|next|must|no later than|register by|apply by|now accepting|open until|save the date|coming)\b/i,PAST=/\b(?:was|were|held|approved|adopted|minutes|results?|passed|amended|effective|revised|updated|posted|published|recap|established|since|ended|closed|expired|previous|former)\b/i;
const ARCHIVE=/minutes|agendas?|results?|archive|reports?|budgets?|audits?|annual|ordinance|resolution|plans?\b|census|study|history|newsletter|awards?|recap|photos?|since|©|copyright|established|approved|adopted|passed|\bact\b|\blaws?\b|bill|master|comprehensive|financial|rfp|bids?|fy ?\d/i;
const day=864e5,iso=d=>new Date(d+'T00:00:00Z').getTime();
const nice=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const tagCode=e=>{const s=clean((e.outerHTML||'').replace(/>[\s\S]*$/,'>'));return s.length>260?s.slice(0,257)+'…':s};
const file=u=>{try{return decodeURIComponent(new URL(u,'https://x.invalid/').pathname.split('/').pop())||u}catch{return u}};
const lastYear=s=>s.search(/20\d\d\b(?!.*\b20\d\d\b)/);
/* A sentence that treats a past date as still ahead. Returns what to say about it, or null. */
export function stale(s,today){
 const d=dates(s),at=lastYear(s),near=s.slice(Math.max(0,at-90),at+70);
 return d.length&&d.every(v=>iso(v)<iso(today)-day)&&FUTURE.test(near)&&!PAST.test(near)&&!/for example|e\.g\./i.test(s)?`${nice(d.sort().at(-1))} has passed`:null;
}
export const generic=s=>/^(?:home(?: ?page)?|untitled(?: document)?|index|welcome|page|document)?$/i.test(clean(s));
const share=(bad,total)=>bad===0?1:bad/total<=.15?.5:0;
const W=(sc,name)=>({sc,name});

/* run returns null when the check does not apply, or {value:1|.5|0, items:[{text,detail,code}], note}. */
export const CHECKS=[
 {id:'alt',criterion:'legibility',weight:3,wcag:W('1.1.1','Non-text content'),problem:'Images with no description',ok:'Images have a description or are marked decorative',why:'People using a screen reader hear a file name or nothing.',fix:'Add alt text that says what the image tells people. Use alt="" if it is only decoration.',
  run(p){const im=all(p.body,'img').filter(i=>!hidden(i)&&attr(i,'role')!=='presentation'&&attr(i,'role')!=='none'&&attr(i,'width')!=='1'&&attr(i,'height')!=='1');if(!im.length)return null;
   const none=im.filter(i=>i.getAttribute('alt')===null&&!attr(i,'aria-label')),name=im.filter(i=>/^(?:img|image|dsc|photo|screenshot)?[-_ ]?\d*[\w-]*\.(?:jpe?g|png|gif|webp|svg)$/i.test(clean(attr(i,'alt'))));
   const bad=[...none,...name];return {value:share(bad.length,im.length),items:bad.map(i=>({text:file(attr(i,'src')||attr(i,'data-src')||'image').slice(0,90),detail:none.includes(i)?'No alt attribute':'The alt text is a file name',code:tagCode(i)})),note:`${bad.length} of ${im.length} images`}}},
 {id:'contrast',criterion:'legibility',weight:3,rendered:true,wcag:W('1.4.3','Contrast (minimum)'),problem:'Text too faint against its background',ok:'Text stands out from its background',why:'Hard to read for older eyes, low vision, or a phone in sunlight.',fix:'Darken the text or lighten the background until the ratio is at least 4.5 to 1, or 3 to 1 for large text.',
  run(p,o){const r=o.rendered;if(!r?.contrast)return null;return {value:r.contrast.length?0:1,items:r.contrast.map(c=>({text:cut(c.text,90),detail:`${c.ratio} to 1, needs ${c.need}. Text ${c.fg} on ${c.bg}${c.count>1?`, ${c.count} places`:''}`}))}}},
 {id:'zoom',criterion:'legibility',weight:3,wcag:W('1.4.4','Resize text'),problem:'The page does not adapt to phones, or blocks zoom',ok:'The page is set up for phones and allows zoom',why:'People on phones get tiny text or cannot enlarge it.',fix:'Use this tag, with no maximum-scale or user-scalable setting.',
  run(p){const m=p.doc.querySelector('meta[name="viewport" i]'),c=attr(m||p.body,'content')||'';const locked=/user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*(?:1(?:\.\d)?|0\.\d+)\b/i.test(c);
   return m&&!locked?{value:1,items:[]}:{value:0,items:[{text:m?'Zoom is limited':'No viewport tag',code:m?tagCode(m):undefined}],snippet:'<meta name="viewport" content="width=device-width, initial-scale=1">'}}},
 {id:'lang',criterion:'legibility',weight:2,wcag:W('3.1.1','Language of page'),problem:'The page does not say what language it is in',ok:'The page declares its language',why:'Screen readers may read it with the wrong accent, and translation tools can misfire.',fix:'Set the language on the html tag.',
  run(p){return clean(attr(p.doc.documentElement,'lang'))?{value:1,items:[]}:{value:0,items:[],snippet:'<html lang="en">'}}},
 {id:'smalltext',criterion:'legibility',weight:1,rendered:true,problem:'Very small text',ok:'Text is at least 12 pixels',why:'Small text is the first thing older readers give up on.',fix:'Use at least 16 pixels for body text and 12 for notes.',
  run(p,o){const s=o.rendered?.small;if(!s)return null;return {value:s.length?0:1,items:s.map(x=>({text:cut(x.text,90),detail:x.size+' pixels'}))}}},
 {id:'walls',criterion:'legibility',weight:2,problem:'Paragraphs too long to scan',ok:'Paragraphs are short',why:'Most people scan. A block over 100 words hides its own answer.',fix:'Split at each new idea, or turn a run of conditions into a list.',
  run(p){if(p.prose.length<2)return null;const b=p.prose.map(t=>({t,n:words(t).length})).filter(x=>x.n>100).sort((a,b)=>b.n-a.n);return {value:b.length===0?1:b.length===1?.5:0,items:b.map(x=>({text:cut(x.t,130),detail:x.n+' words'}))}}},
 {id:'caps',criterion:'legibility',weight:1,problem:'Long text in capitals',ok:'No long text in capitals',why:'Capitals are slower to read and some screen readers spell them out.',fix:'Use sentence case. Use bold for the one thing that matters most.',
  run(p){const b=p.blocks.filter(b=>b.text.length>60&&!/[a-z]/.test(b.text)&&/[A-Z]{4}/.test(b.text));return {value:b.length?0:1,items:b.map(x=>({text:cut(x.text,130)}))}}},

 {id:'grade',criterion:'understandability',weight:3,problem:'Written above most people’s comfort level',ok:'Written at about a middle-school level',why:'Many residents will give up or guess. Plain-language guides usually aim for grade 8 or lower.',fix:'Shorten sentences first, then swap long words for short ones.',
  run(p){const s=p.prose.flatMap(sentences).filter(x=>words(x).length>=4);const w=s.flatMap(words);if(w.length<80)return null;
   const g=Math.round(gradeOf(s)*10)/10;return {value:g<=9?1:g<=12?.5:0,metric:Math.max(1,g),items:g<=9?[]:[{text:`Reads at about grade ${g}`,detail:'Flesch-Kincaid estimate from the page’s sentences'}]}}},
 {id:'sentences',criterion:'understandability',weight:2,problem:'Sentences that run too long',ok:'Sentences are short',why:'Past 25 words, readers lose the start before they reach the end.',fix:'Give each sentence one job. Split at “and,” “which” and “provided that.”',
  run(p){const s=p.prose.flatMap(sentences).filter(x=>words(x).length>=4);if(s.length<4)return null;const b=s.map(t=>({t,n:words(t).length})).filter(x=>x.n>25).sort((a,b)=>b.n-a.n);const f=b.length/s.length;
   return {value:f<=.1?1:f<=.25?.5:0,items:f<=.1?[]:b.map(x=>({text:cut(x.t,260),detail:x.n+' words'})),note:`${b.length} of ${s.length} sentences`}}},
 {id:'jargon',criterion:'understandability',weight:2,problem:'Official words with a plainer choice',ok:'Few official words',why:'People look for the words they use themselves.',fix:'Swap in the plain word, then read the sentence aloud.',
  run(p){if(p.wordCount<60)return null;const n=new Map();for(const b of p.blocks)for(const m of b.text.matchAll(PLAIN_RE)){const k=m[1].toLowerCase(),e=n.get(k)||{c:0,s:b.text,i:m.index};e.c++;n.set(k,e)}
   const items=[...n].sort((a,b)=>b[1].c-a[1].c).map(([k,e])=>({text:`“${k}” → ${PLAIN[k]?`“${PLAIN[k]}”`:'cut it'}`,detail:`${e.c>1?e.c+' times. ':''}“${(e.i>60?'…':'')+cut(e.s.slice(Math.max(0,e.i-60)).replace(/^\S*\s/,e.i>60?'':'$&'),130)}”`})),total=[...n.values()].reduce((a,e)=>a+e.c,0),rate=total/p.wordCount*1000;
   return {value:total<2||rate<4?1:rate<12?.5:0,items:total<2||rate<4?[]:items,note:`${total} uses`}}},
 {id:'acronyms',criterion:'understandability',weight:1,problem:'Abbreviations nobody explains',ok:'Abbreviations are spelled out',why:'Staff know them. Residents often do not.',fix:'Spell it out the first time, with the short form in brackets.',
  run(p){const t=p.blocks.filter(b=>/[a-z]/.test(b.text)).map(b=>b.text).join('\n'),n=new Map();for(const m of t.matchAll(/\b[A-Z]{3,6}\b/g))if(!KNOWN.has(m[0]))n.set(m[0],(n.get(m[0])||0)+1);
   const bad=[...n].filter(([a,c])=>c>=2&&!new RegExp('\\('+a+'s?\\)|\\b'+a+'\\s*\\(|\\b'+a.split('').map(l=>l+'[a-z]+').join('[\\s-]+(?:(?:of|and|for|the|to|in)\\s+)*')).test(t)).sort((a,b)=>b[1]-a[1]);
   return {value:bad.length===0?1:bad.length<3?.5:0,items:bad.map(([a])=>({text:a,detail:'Never spelled out'}))}}},
 {id:'language',criterion:'understandability',weight:1,problem:'No sign of another language',ok:'Offers another language',why:'Residents who read another language have no way in.',fix:'Link to a translated page or say how to get an interpreter, written in that language.',
  run(p){const y=/español|en espanol|한국어|tiếng việt|中文|kreyòl|русский|العربية|português|language (?:assistance|access|help|line)|interpreters?\b|translat/i.test(p.everything)||p.doc.querySelector('[hreflang]:not([hreflang^="en" i]):not([hreflang="x-default" i]),#google_translate_element,[class*="gtranslate"],[id*="translate" i],[class*="translate" i]:not([class*="notranslate" i])');return {value:y?1:0,items:[]}}},

 {id:'title',criterion:'navigability',weight:2,wcag:W('2.4.2','Page titled'),problem:'The browser title does not say what the page is',ok:'The browser title describes the page',why:'It is what people see in search results, tabs and bookmarks.',fix:'Write the page topic first, then the agency name.',
  run(p){const t=p.title,bad=generic(t);return {value:bad?0:1,items:bad?[{text:t||'Empty title'}]:[]}}},
 {id:'h1',criterion:'navigability',weight:2,wcag:W('1.3.1','Info and relationships'),problem:'No single main heading',ok:'One main heading',why:'People and screen readers use it to confirm they are in the right place.',fix:'Give the page one h1 that names the topic.',
  run(p){const h=p.headings.filter(h=>h.level===1);return {value:h.length===1?1:h.length?.5:0,items:h.length>1?h.map(x=>({text:cut(x.text,90)})):h.length?[]:[{text:'No h1 on the page'}]}}},
 {id:'headings',criterion:'navigability',weight:2,problem:'Long stretches with no headings',ok:'Headings break up the page',why:'Headings are how people find their part of the page.',fix:'Add a heading at least every 250 words. Use the question it answers.',
  run(p){if(p.wordCount<250)return null;const n=p.blocks.filter(b=>b.heading).length,r=p.wordCount/Math.max(1,n);return {value:r<=300&&n>1?1:r<=600&&n>1?.5:0,items:r<=300&&n>1?[]:[{text:`${n} ${n===1?'heading':'headings'} for ${p.wordCount.toLocaleString('en-US')} words`}]}}},
 {id:'order',criterion:'navigability',weight:1,wcag:W('1.3.1','Info and relationships'),problem:'Heading levels that skip',ok:'Heading levels are in order',why:'A skipped level sounds like missing content to a screen reader user.',fix:'Step down one level at a time. Change size with CSS, not with the level.',
  run(p){if(p.headings.length<2)return null;const b=[];p.headings.forEach((h,i)=>{const q=p.headings[i-1];if(q&&h.level>q.level+1)b.push({text:cut(h.text,90),detail:`Level ${q.level} jumps to level ${h.level}`})});return {value:b.length===0?1:b.length===1?.5:0,items:b}}},
 {id:'linktext',criterion:'navigability',weight:2,wcag:W('2.4.4','Link purpose'),problem:'Links that do not say where they go',ok:'Links say where they go',why:'“Click here” means nothing in a list of links or to someone scanning.',fix:'Name the destination, such as “Download the permit application (PDF, 2 pages).”',
  run(p){const l=p.links.filter(l=>l.name&&l.url),b=l.filter(x=>(GENERIC.test(x.name)&&(!x.aria||GENERIC.test(x.aria)))||/^(?:https?:\/\/\S+|www\.\S{25,})$/i.test(x.name));if(!l.length)return null;
   return {value:b.length===0?1:b.length<3?.5:0,items:b.map(x=>({text:`“${cut(x.name,80)}”`,detail:'Goes to '+cut(x.url,140)}))}}},
 {id:'emptylinks',criterion:'navigability',weight:3,wcag:W('4.1.2','Name, role, value'),problem:'Links or buttons with no name',ok:'Every link and button has a name',why:'A screen reader says only “link.” Nobody can tell what it does.',fix:'Add text, or an aria-label that says what it does.',
  run(p){const a=all(p.body,'a[href],button').filter(e=>!hidden(e));if(!a.length)return null;const b=a.filter(e=>!clean(textOf(e))&&!clean(attr(e,'aria-label'))&&!clean(attr(e,'title'))&&!attr(e,'aria-labelledby')&&!all(e,'img[alt],svg title,[aria-label]').some(i=>clean(attr(i,'alt')||attr(i,'aria-label')||(/^title$/i.test(i.tagName)?i.textContent:''))));
   return {value:share(b.length,a.length),items:b.map(e=>({text:/^a$/i.test(e.tagName)?'Link to '+cut(attr(e,'href')||'nowhere',90):'Button',code:tagCode(e)})),note:`${b.length} of ${a.length}`}}},
 {id:'skip',criterion:'navigability',weight:1,wcag:W('2.4.1','Bypass blocks'),problem:'No way to skip the menu',ok:'Keyboard users can skip to the content',why:'Keyboard users press Tab through every menu item on every page.',fix:'Wrap the content in a main element and make this the first link on the page.',
  run(p){const y=p.doc.querySelector('main,[role="main"]')||p.links.slice(0,8).some(l=>/^#/.test(l.href)&&/skip|main content/i.test(l.name));return {value:y?1:0,items:[],snippet:y?undefined:'<a class="skip-link" href="#main">Skip to main content</a>\n<main id="main">…</main>'}}},
 {id:'tables',criterion:'navigability',weight:1,wcag:W('1.3.1','Info and relationships'),problem:'Tables with no header cells',ok:'Tables have header cells',why:'A screen reader reads the numbers with no idea what they are.',fix:'Mark the first row or column with th.',
  run(p){const t=all(p.body,'table').filter(t=>!hidden(t)&&!/presentation|none/.test(attr(t,'role')||'')&&!all(t,'table').length&&all(t,'tr').length>=2&&all(all(t,'tr')[0],'td,th').length>=2);if(!t.length)return null;const b=t.filter(t=>!all(t,'th').length);return {value:share(b.length,t.length),items:b.map(t=>({text:cut(textOf(t),110)}))}}},
 {id:'frames',criterion:'navigability',weight:1,wcag:W('4.1.2','Name, role, value'),problem:'Embedded content with no title',ok:'Embedded content has a title',why:'A screen reader cannot say what the map, video or form is.',fix:'Add a title attribute that names it.',
  run(p){const f=all(p.body,'iframe').filter(f=>!hidden(f)&&!/display:\s*none/.test(attr(f,'style')||'')&&attr(f,'height')!=='0'&&attr(f,'width')!=='0');if(!f.length)return null;const b=f.filter(f=>!clean(attr(f,'title'))&&!attr(f,'aria-label'));return {value:b.length?0:1,items:b.map(f=>({text:cut(attr(f,'src')||'Embedded frame',110),code:tagCode(f)}))}}},
 {id:'dead',criterion:'navigability',weight:3,problem:'Links that go nowhere',ok:'Tested links work',why:'The visit ends there, and so does trust in the rest of the page.',fix:'Point the link at the new address, or remove it.',
  run(p,o){if(!o.tested?.size)return null;const seen=new Set(),l=p.links.filter(l=>l.url&&o.tested.has(l.url)&&!seen.has(l.url)&&seen.add(l.url));if(!l.length)return null;const b=l.filter(l=>o.tested.get(l.url)==='dead');return {value:b.length?0:1,items:b.map(l=>({text:`“${cut(l.name,80)||'Unnamed link'}”`,detail:l.url})),note:`${l.length} tested`}}},

 {id:'expired',criterion:'currency',weight:3,problem:'Past dates written as if they are still ahead',ok:'No past dates presented as upcoming',why:'Someone plans around a deadline that has already gone.',fix:'Update or remove the date. Move finished events to an archive.',
  run(p,o){const b=[];for(const x of p.blocks)for(const s of sentences(x.text)){const d=stale(s,o.today),at=lastYear(s);if(d)b.push({text:cut(at>170?'…'+s.slice(at-140).replace(/^\S*\s/,''):s,220),detail:d})}
   return {value:b.length?0:1,items:b}}},
 {id:'oldyears',criterion:'currency',weight:2,problem:'Headings and links that name a past year',ok:'Headings and links name no past year',why:'People cannot tell whether the information still applies.',fix:'Link to this year’s version, or say the older one still applies.',
  run(p,o){const y=+o.today.slice(0,4),old=t=>{const m=(t.match(/\b20[0-3]\d\b/g)||[]).map(Number);return m.length&&Math.max(...m)<y&&!ARCHIVE.test(t)},b=[...p.headings.filter(h=>old(h.text)).map(h=>({text:cut(h.text,110),detail:'Heading'})),...p.links.filter(l=>l.content&&old(l.name)).map(l=>({text:cut(l.name,110),detail:'Link to '+cut(l.url||l.href,120)}))];
   const u=b.filter((x,i)=>b.findIndex(z=>z.text===x.text)===i);return {value:u.length===0?1:u.length<3?.5:0,items:u}}},
 {id:'updated',criterion:'currency',weight:1,problem:'No recent review date',ok:'Shows a review date from the past year',why:'Without one, people cannot tell if anyone still looks after the page.',fix:'Add “Last reviewed” with a date, and review each page at least once a year.',
  run(p,o){const m=p.everything.match(/\b(?:last |page )?(?:updated|modified|reviewed|revised)(?: on| date)?:?.{0,40}/gi)||[],d=m.flatMap(dates).filter(v=>iso(v)<=iso(o.today)+day).sort().at(-1),t=attr(p.doc.querySelector('meta[property="article:modified_time"],meta[name="last-modified" i],meta[name="dcterms.modified" i]')||p.body,'content');
   const v=d||(/^20\d\d-\d\d-\d\d/.test(t||'')?t.slice(0,10):null);if(!v)return {value:0,items:[{text:'No “last updated” or “last reviewed” date'}]};const fresh=iso(o.today)-iso(v)<=366*day;return {value:!d?.5:fresh?1:.5,items:fresh&&d?[]:[{text:d?`Last updated ${nice(v)}`:`Changed ${nice(v)}, but only the page code says so`}]}}},

 {id:'action',criterion:'actionability',weight:3,only:'service',problem:'No link or button that starts the task',ok:'A link or button starts the task',why:'People read the page and still do not know where to click.',fix:'Add a button near the top that starts with a verb: “Apply for…,” “Pay your…,” “Request a….”',
  run(p){const l=p.links.filter(l=>l.content&&l.name.length<90&&(ACTION.test(l.name)&&!/^(?:contact|view|find)\b/i.test(l.name)||/\b(?:apply|application|register|renew|pay|request|schedule|enroll|sign up|portal|online form)\b/i.test(l.name)&&!/^how\b/i.test(l.name))),b=all(p.root,'button,input[type="submit"]').filter(e=>p.content(e)&&ACTION.test(clean(textOf(e))||clean(attr(e,'value')))&&!/^search/i.test(clean(textOf(e))));return {value:l.length||b.length?1:0,items:[]}}},
 {id:'pdf',criterion:'actionability',weight:2,problem:'Steps that depend on a PDF or Word file',ok:'No step depends on a PDF or Word file',why:'Hard to fill in on a phone, and often unreadable to a screen reader.',fix:'Offer a web form, or accept the details by phone. Label files with type and length.',
  run(p){const l=p.links.filter(l=>l.content&&/\.(?:pdf|docx?|xlsx?)(?:$|\?)|\/DocumentCenter\/View\//i.test(l.url||'')),f=l.filter(l=>/\b(?:form|application|apply|register|request|affidavit|enroll|sign|petition|waiver)/i.test(l.name));if(!l.length)return null;return {value:f.length===0?1:f.length<3?.5:0,items:f.map(l=>({text:cut(l.name,110),detail:l.url}))}}},
 {id:'labels',criterion:'actionability',weight:3,wcag:W('3.3.2','Labels or instructions'),problem:'Form fields with no label',ok:'Form fields have labels',why:'A screen reader user cannot tell what to type. Placeholder text disappears once anyone starts.',fix:'Give each field a visible label tied to its id.',
  run(p){const f=all(p.body,'input,select,textarea').filter(e=>!hidden(e)&&!/^(?:hidden|submit|button|reset|image)$/i.test(attr(e,'type')||'')&&!/display:\s*none/.test(attr(e,'style')||'')&&attr(e,'tabindex')!=='-1');if(!f.length)return null;const ids=new Set(all(p.body,'label[for]').filter(l=>clean(textOf(l))).map(l=>attr(l,'for')));
   const b=f.filter(e=>!(attr(e,'id')&&ids.has(attr(e,'id')))&&!clean(attr(e,'aria-label'))&&!attr(e,'aria-labelledby')&&!clean(attr(e,'title'))&&!(up(e,'label')&&clean(textOf(up(e,'label')))));return {value:share(b.length,f.length),items:b.map(e=>({text:attr(e,'name')||attr(e,'placeholder')||'Unnamed field',code:tagCode(e)})),note:`${b.length} of ${f.length} fields`}}},
 {id:'tel',criterion:'actionability',weight:1,problem:'Phone numbers you cannot tap',ok:'Phone numbers can be tapped',why:'Most people look this up on the phone they would call from.',fix:'Link the number.',
  run(p){const n=[...new Set((p.plain.match(PHONE)||[]).map(x=>x.replace(/\D/g,'').slice(-10)).filter(x=>x.length===10))];if(!n.length)return null;const t=new Set(p.links.filter(l=>/^tel:/i.test(l.href)).map(l=>l.href.replace(/\D/g,'').slice(-10))),b=n.filter(x=>!t.has(x)),f=x=>`${x.slice(0,3)}-${x.slice(3,6)}-${x.slice(6)}`;return {value:b.length?0:1,items:b.map(x=>({text:f(x)})),snippet:b.length?`<a href="tel:+1${b[0]}">${f(b[0])}</a>`:undefined}}}
];

/* Checks software cannot do. A person answers them; answers count like any other check. */
export const BY_HAND=[
 {id:'hand-phone',criterion:'legibility',weight:3,q:'Open the page on a phone and zoom to 200%. Can you read all of it without scrolling sideways?'},
 {id:'hand-explain',criterion:'understandability',weight:3,q:'Ask someone who does not work here to read it once. Can they say in their own words who it is for and what to do?'},
 {id:'hand-keyboard',criterion:'navigability',weight:3,q:'Put the mouse away. Can you reach every link and field with Tab, and always see where you are?'},
 {id:'hand-true',criterion:'currency',weight:3,q:'Compare fees, deadlines and rules with the current ordinance, form or program manager. Do they all match?'},
 {id:'hand-try',criterion:'actionability',weight:3,q:'Follow the steps as a resident would, stopping before you submit. Does every step work?'}
];

export function audit(doc,{url,today,kind,rendered=null,tested=null}={}){
 const p=read(doc,url),type=kind&&KINDS[kind]?kind:pageKind(p),o={today,rendered,tested};
 const results=CHECKS.map(c=>{
  const r=c.only&&c.only!==type?null:c.run(p,o);
  return {id:c.id,criterion:c.criterion,weight:c.weight,value:r?r.value:null,count:r?r.items.length:0,items:r?r.items.slice(0,25):[],...(r?.note?{note:r.note}:{}),...(r?.snippet?{snippet:r.snippet}:{}),...(r?.metric!=null?{metric:r.metric}:{})};
 });
 const qs=answers(p,type,o.today);
 return {url,title:p.title||url,kind:type,words:p.wordCount,grade:results.find(r=>r.id==='grade').metric??null,questions:qs,results,...scoreOf(results,qs)};
}
/* Each criterion is the weighted share of its checks that pass. Criteria with nothing to check are left out of the total. */
export function scoreOf(results,questions=[],hand={}){
 const parts=[...results.filter(r=>r.value!==null).map(r=>[r.criterion,r.weight,r.value]),...questions.filter(q=>q.expected).map(q=>[q.criterion,2,q.found?1:0]),...BY_HAND.filter(h=>hand[h.id]!=null).map(h=>[h.criterion,h.weight,hand[h.id]?1:0])];
 const scores={};let sum=0,total=0;
 for(const c of CRITERIA){const x=parts.filter(q=>q[0]===c.id),w=x.reduce((n,q)=>n+q[1],0);scores[c.id]=w?Math.round(x.reduce((n,q)=>n+q[1]*q[2],0)/w*100):null;if(w){sum+=scores[c.id]*c.weight;total+=c.weight}}
 return {scores,score:total?Math.round(sum/total):0};
}
/* A page whose text is added by scripts arrives almost empty. Scoring that would judge the wrong thing. */
export const hollow=(page,html)=>page.wordCount<20&&/<script/i.test(html);
export const HOLLOW='The page builds its text in the browser, so our reader saw almost none of it';
