// FirstVote method 4: read one election office page the way a first-time voter would.
// Pure functions over a parsed document, so the same input always gives the same score.
export const METHOD='4.0';
export const POINTS=Object.freeze({clear:1,indirect:.5,outdated:.5,broken:0,missing:0});
export const GROUPS=[
 {id:'registration',label:'Registration'},
 {id:'options',label:'Ways to vote'},
 {id:'preparation',label:'Getting ready'},
 {id:'support',label:'Help'}
];
const STATE={
 mvp:'https://mvp.sos.ga.gov/s/',
 register:'https://georgia.gov/register-vote',
 early:'https://georgia.gov/vote-early-person',
 mail:'https://georgia.gov/vote-absentee-ballot',
 id:'https://sos.ga.gov/page/georgia-voter-identification-requirements',
 dates:'https://sos.ga.gov/page/election-calendar-and-events',
 guide:'https://georgia.gov/georgia-election-guide',
 faq:'https://sos.ga.gov/page/elections-faq',
 day:'https://georgia.gov/vote-in-person-election-day'
};
// link: label that names the task. body: a sentence on the page that answers it. portal: Georgia's My Voter Page covers it.
export const TASKS=[
 {id:'register',group:'registration',label:'Register to vote',state:STATE.register,anchor:'Register to vote',dest:/registertovote\.sos|olvr|IsRegisterNow|registering-vote|georgia\.gov\/register/i,not:/you must|status|calendars?|deadlines?|coordinator|registering voters|maintaining|eligible|last day|providing/i,
  link:/\bregister(?:ing)? (?:to vote|online)|\bregister here\b|voter registration (?:application|form|online|info)|online voter registration|registration to vote|\bvoter registration\b/i,
  body:/\b(?:to|can|may|must|how to|you) register(?: to vote)?\b[^.]{0,120}\b(?:online|by mail|in person|office|application|form|website)\b|\bregister (?:to vote )?(?:online|in person|by mail)\b/i},
 {id:'eligibility',group:'registration',label:'See who can register',state:STATE.register,anchor:'Who can register',
  link:/voter (?:qualifications|eligibility|requirements)|who can (?:vote|register)|(?:registration|voting) (?:requirements|eligibility|qualifications)|qualifications (?:to|for) (?:vote|regist)|eligib\w+ to (?:vote|register)|to register(?: to vote)?,? you must|registration requirements/i,not:/uniformed|armed forces|not voted|moved/i,
  body:/\b(?:be a )?(?:citizen of the United States|(?:U\.? ?S\.?|United States) citizen)|\bat least 17\s?(?:1\/2|½|and (?:a|one)[- ]half)/i},
 {id:'status',group:'registration',label:'Check your registration',state:STATE.mvp,anchor:'Check your registration',portal:true,
  link:/check (?:my |your |on )?(?:voter |voting )?(?:registration|status)|am i registered|verify (?:my |your )?(?:voter )?registration|voter(?: registration)? status|registration status|status of (?:my|your) registration|(?:if|whether) you(?: a|')re (?:already )?registered/i,
  not:/postage/i,
  body:/\b(?:check|verify|confirm)\b[^.]{0,60}\b(?:registration status|voter status|voter registration|if you(?: a|')re registered)/i},
 {id:'poll',group:'options',label:'Find your polling place',state:STATE.mvp,anchor:'Find your polling place',portal:true,not:/early|advance|drop ?box|ballots?\b|announce|\bmoved?\b|\bnew\b(?!!)|change|will be open/i,
  link:/poll(?:ing)? (?:place|location|site|precinct)s?|poll(?:ing)?(?: place)? locator|voting (?:location|precinct|place)s?|(?:find|look ?up|list of)[^|]{0,20}precincts?|precincts?(?: (?:list|addresses|locations?|map|finder|information|&|and)|$)|where (?:do i|to) vote/i,
  body:/\b(?:polling (?:place|location|site)s?|precinct)s?\b[^.]{0,80}\b\d{2,5} [A-Z][a-z]+/},
 {id:'early',group:'options',label:'Vote early',state:STATE.early,anchor:'Vote early in person',not:/^\d+-\d+-\d+|O\.?C\.?G\.?A|photo id|expands|\bdata\b|by mail$|hours vary/i,
  link:/\b(?:early|advanced?)\b[ ()\/&-]*(?:[\w-]+[ ()\/&-]+){0,3}?vot(?:ing|e)\b|\badvanced? in[- ]person\b|vote early|in[- ]person (?:absentee|early)/i,
  body:/\b(?:early|advanced?)(?: in[- ]person)? voting\b[^.]{0,160}\b(?:\d{1,2}(?::\d{2})? ?[ap]\.?m|monday|begins?|starts?|held|located|office|location)\b/i},
 {id:'mail',group:'options',label:'Vote by mail',state:STATE.mail,anchor:'Vote by mail (absentee ballot)',dest:/securemyabsenteeballot|ballotrequest\.sos|vote-absentee-ballot/i,not:/uocava|overseas|^of |\bdata\b|track|status/i,
  link:/\babsentee\b|vot(?:e|ing) by mail|mail-?in ballot/i,
  body:/\babsentee ballots?\b[^.]{0,160}\b(?:request|appl(?:y|ication)|mail|return|deadline|days? before)\b|\b(?:request|apply for)\b[^.]{0,40}\babsentee\b/i},
 {id:'id',group:'preparation',label:'Know which ID to bring',state:STATE.id,anchor:'Which photo ID to bring',not:/to register|registration|application|license application/i,
  link:/\bvoter i\.?d\b|\bphoto i\.?d|(?:voter|photo|voting) (?:identification|id\b)|id(?:entification)? requirements|id needed|(?:acceptable|proper|forms of) (?:id\b|identification)|id card for voting|\bid.?s? (?:for|to) vot/i,
  body:/\bphoto (?:i\.?d\.?|identification)\b|(?:driver.?s license|passport)[^.]{0,120}\b(?:vote|voting|polls?|identification)\b/i},
 {id:'ballot',group:'preparation',label:'See a sample ballot',state:STATE.mvp,anchor:'See your sample ballot',portal:true,
  link:/sample ballots?|(?:view|preview|see) (?:my |your )?ballot|what.?s on (?:my|the) ballot/i,
  body:/\b(?:view|see|print|get|find)\b[^.]{0,50}\bsample ballot/i},
 {id:'dates',group:'preparation',label:'Check election dates',state:STATE.dates,anchor:'Election dates and deadlines',not:/sample ballot|as of|are held|special election information/i,
  dest:/elections?-(?:and-voter-registration-)?calendar|calendar-and-events/i,
  link:/elections? (?:calendar|dates?|schedule)|(?:upcoming|current|next|scheduled) elections?|(?:voting|election|important|key) (?:dates|deadlines)|(?:20\d\d) election (?:calendar|dates|schedule|information)|voter registration deadlines?/i,
  dates:true},
 {id:'help',group:'support',label:'Contact the election office',state:STATE.guide,anchor:'Contact the election office',contact:true},
 {id:'guide',group:'support',label:'Read a voter guide or FAQ',state:STATE.guide,anchor:'Voter guide and FAQ',not:/absentee|advance|early|in person|covid|non-ga|change|deadline|last day|registering|registration|notice/i,
  link:/\bf\.?a\.?q|frequently asked|voter(?:'?s)? (?:guide|information|info|education|resources|tools)|voting (?:guide|information|info|procedures|instructions|rules)|voting in \w+|how (?:to|do i) vote|know before you|first.?time voter|what (?:to expect|you need)|election (?:day )?(?:guide|information|info)\b/i},
 {id:'language',group:'support',label:'Get help in another language',state:STATE.guide,anchor:'Language help',
  link:/en español|\bespañol\b|\bspanish\b|language (?:assistance|access|help|services)|bilingual|한국어|tiếng việt|中文/i,language:true}
];
const NOT=/\b(?:results?|candidates?|qualifying|minutes|agendas?|poll (?:workers?|watchers?)|pollworkers?|employment|jobs?|campaign|meetings?|redistrict\w*|recount|archives?|turnout|statistics|challeng\w+|open records|(?:voter|registration) (?:lists?|files?)|absentee files?|database|ethics|processing|reconcil\w*|tally|provisional|certif\w+|training|cancel\w*|number of|have voted|rule no|will meet|\bRLA\b|facebook|daily|reports?|reporting|totals|scanning|tabulation|computation|canvass\w*|audits?|testing|L ?& ?A|notice of intent|polic(?:y|ies)|summary|warrant|issuing|wait times?)\b/i;
export const clean=s=>String(s??'').replace(/[\u200b\u00ad\ufeff]/g,'').replace(/\s+/g,' ').trim();
const cut=(s,n=170)=>{s=clean(s);return s.length>n?s.slice(0,n-1).replace(/\s\S*$/,'')+'…':s};
export const isState=u=>{try{const h=new URL(u).hostname;return /(?:^|\.)(?:sos\.ga\.gov|georgia\.gov)$/.test(h)}catch{return false}};
const isPortal=u=>{try{const x=new URL(u);return /(?:^|\.)mvp\.sos\.ga\.gov$/.test(x.hostname)&&!/olvr|voter-registration|qualifying|candidate/i.test(x.href)}catch{return false}};
const olvr=u=>/registertovote\.sos\.ga\.gov|olvr|IsRegisterNow/i.test(u);
export function absolute(href,base){try{const u=new URL(String(href).trim(),base);if(u.hostname==='www.google.com'&&u.pathname==='/url'&&u.searchParams.get('q'))return absolute(u.searchParams.get('q'),base);if(!/^https?:$/.test(u.protocol))return null;u.hash='';return u.href}catch{return null}}
export const key=u=>{try{const x=new URL(u);return x.hostname.replace(/^www\./,'').toLowerCase()+x.pathname.replace(/\/$/,'').toLowerCase()+x.search}catch{return u}};
const INLINE=/^(?:A|B|I|U|EM|STRONG|SPAN|FONT|SUP|SUB|SMALL|MARK|ABBR|LABEL)$/;
export function textOf(node){
 let s='';
 for(const n of node.childNodes||[]){
  if(n.nodeType===3)s+=n.nodeValue;
  else if(n.nodeType===1&&!/^(?:SCRIPT|STYLE|NOSCRIPT|TEMPLATE|SVG)$/i.test(n.tagName)){const t=textOf(n);s+=INLINE.test(n.tagName)?t:' '+t+' '}
 }
 return s;
}
const tidy=s=>clean(s).replace(/^(?:more about|read more about|learn more about)\s+/i,'').replace(/\s*[-–(]?\s*(?:website )?\(?opens? (?:in )?(?:a )?new (?:tab|window)\)?.*$/i,'').trim();
function labelOf(a){return tidy(textOf(a))||tidy(a.getAttribute('aria-label'))||tidy(a.getAttribute('title'))||clean(Array.from(a.querySelectorAll('img[alt]')).map(i=>i.getAttribute('alt')).join(' '))}
export function links(doc,url){
 const out=[],seen=new Set(),b=doc.querySelector('base[href]')?.getAttribute('href');
 if(b)url=absolute(b,url)||url;
 for(const a of doc.querySelectorAll('a[href]')){
  const to=absolute(a.getAttribute('href'),url),label=labelOf(a);
  if(!to||!label||label.length>160||/cdn-cgi|cancelmyregistration/.test(to))continue;
  const k=key(to)+'|'+label.toLowerCase();if(seen.has(k))continue;seen.add(k);
  out.push({label,url:to});
 }
 return out;
}
// Many county pages copy the state's list of what My Voter Page shows. The list points at the portal; it is not local information.
const COPIED=/^(?:your )?(?:voter registration status|mail-?in application(?: and ballot status)?|poll(?:ing)? locations?|early voting locations?|elected officials|registration information|sample ballots? for the upcoming elections?|ballot status|absentee by mail application and ballot status|absentee ballot(?: request)? status(?: information)?|provisional ballot status|absentee ballot status)[.;,:]?$/i;
// Text blocks from the part of the page that is not site furniture.
export function blocks(doc,skip=new Set()){
 const body=doc.querySelector('body')||doc.documentElement||doc;
 const root=doc.querySelector('main,[role="main"]')||body;
 const use=clean(root.textContent).length>200?root:body,out=[],seen=new Set();
 const bad=e=>{for(let p=e;p&&p!==use;p=p.parentElement){if(/^(?:SCRIPT|STYLE|NOSCRIPT|TEMPLATE|NAV|FOOTER)$/.test(p.tagName))return true}return false};
 for(const e of use.querySelectorAll('h1,h2,h3,h4,h5,h6,p,li,td,th,dt,dd,summary,button,strong,div,span,address')){
  if(bad(e)||e.querySelector('p,li,td,div,h1,h2,h3,h4,table,ul,script,style'))continue;
  const t=clean(textOf(e));
  if(t.length<3||t.length>1500||seen.has(t)||skip.has(t))continue;
  seen.add(t);out.push({heading:/^H\d$/.test(e.tagName),text:t});
 }
 return out;
}
const MONTH='(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan\\.?|Feb\\.?|Mar\\.?|Apr\\.?|Aug\\.?|Sept?\\.?|Oct\\.?|Nov\\.?|Dec\\.?)';
export function datesIn(text){
 const out=[];
 for(const m of text.matchAll(new RegExp('\\b('+MONTH+')\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)\\b','gi'))){const t=Date.parse(m[1].replace('.','').slice(0,3)+' '+m[2]+' '+m[3]+' UTC');if(t)out.push(new Date(t).toISOString().slice(0,10))}
 for(const m of text.matchAll(/\b(\d{1,2})\/(\d{1,2})\/(20\d\d)\b/g)){const t=Date.UTC(+m[3],m[1]-1,+m[2]);if(m[1]<13&&m[2]<32)out.push(new Date(t).toISOString().slice(0,10))}
 return out;
}
const PHONE=/(?:\(\s*\d{3}\s*\)|(?<!\d)\d{3})[\s.\-\u2010-\u2015/)]{0,3}\d{3}[\s.\-\u2010-\u2015]{1,3}\d{4}(?!\d)/g;
const GA=new Set(['229','404','470','478','678','706','762','770','912','943']);
export function phones(text){return [...new Set((text.match(PHONE)||[]).map(p=>p.replace(/\D/g,'')).filter(p=>p.length===10&&GA.has(p.slice(0,3))).map(p=>`${p.slice(0,3)}-${p.slice(3,6)}-${p.slice(6)}`))]}
// A heading that only repeats the office name is not an answer.
const generic=(t,s)=>t.id==='register'&&/^(?:board of )?(?:elections?|voter registration)(?: ?(?:&|and|\/|,) ?(?:elections?|(?:voter )?registrations?))*(?: (?:office|department|board))?$|office|department|director|supervisor|board/i.test(s)||t.id==='register'&&/elections? (?:&|and) (?:voter )?registration/i.test(s)||t.id==='guide'&&/^(?:election|voter|voting) (?:info|information)$/i.test(s);
const sentence=(text,re)=>{const s=text.split(/(?<=[.!?])\s+(?=[A-Z0-9])/).find(x=>re.test(x));return cut(s||text)};
/**
 * page: {url,doc}; home: links on the county home page (site furniture, ignored unless the label names the task and the word vote/elect/ballot)
 * subs: pages one click away, [{url,label,doc}]; today: ISO date.
 */
export function evaluate({page,home=[],homeText=new Set(),subs=[],today,dead=new Set()}){
 const homeKeys=new Set(home.map(l=>key(l.url)+'|'+l.label.toLowerCase()));
 const self=key(page.url),mine=links(page.doc,page.url).filter(l=>key(l.url)!==self&&!dead.has(key(l.url)));
 const own=mine.filter(l=>!homeKeys.has(key(l.url)+'|'+l.label.toLowerCase())||/vot|elect|ballot|poll|precinct/i.test(l.label));
 const every=blocks(page.doc,homeText),copied=every.filter(b=>COPIED.test(b.text)).length>=3,text=copied?every.filter(b=>!COPIED.test(b.text)):every,plain=text.map(b=>b.text).join('\n');
 // Pages about working at the polls or running for office answer a different question.
 const subInfo=subs.filter(s=>!NOT.test(s.label)).map(s=>({url:s.url,label:s.label,links:links(s.doc,s.url).filter(l=>!dead.has(key(l.url))),text:blocks(s.doc,homeText)}));
 const named=text.find(b=>b.text.length<=120&&/my voter page/i.test(b.text)),portal=own.find(l=>isPortal(l.url))||((named||copied)&&{label:named?.text||'My Voter Page',url:STATE.mvp}),items={};
 const year=Number(today.slice(0,4));
 const hit=(t,list)=>list.filter(l=>t.link?.test(l.label)&&!(t.id==='register'&&generic(t,l.label))&&!NOT.test(l.label)&&!t.not?.test(l.label)).sort((a,b)=>rank(t,a)-rank(t,b))[0];
 const rank=(t,l)=>l.label.length+(/\b20[0-2]\d\b/.test(l.label)&&!l.label.includes(year)?80:0)+(/\.pdf|DocumentCenter/i.test(l.url)?25:0)+(t.id==='register'&&(olvr(l.url)?-60:0));
 for(const t of TASKS){
  let r=null;
  if(t.contact){
   const near=phones(plain),mail=/[\w.+-]+@[\w.-]+\.\w{2,}|\[email/i.test(plain)||!!page.doc.querySelector('a[href^="mailto:"],a[href*="cdn-cgi/l/email"]');
   const addr=/\b\d{1,5}\s+(?:[NSEW]\.?\s+)?[A-Z][\w.'-]*(?:\s+[\w.'-]+){0,4}\s+(?:St|Street|Ave|Avenue|Rd|Road|Dr|Drive|Blvd|Boulevard|Hwy|Highway|Way|Lane|Ln|Pkwy|Parkway|Sq|Square|Ct|Court|Circle|Cir|Plaza)\b/.test(plain);
   if(near.length)r={status:mail||addr?'clear':'indirect',label:near[0],via:'text',url:page.url};
   else for(const s of subInfo){if(!/contact|staff|office|elect|regist/i.test(s.label))continue;const p=phones(s.text.map(b=>b.text).join('\n'));if(p.length){r={status:'indirect',label:p[0]+' on “'+cut(s.label,50)+'”',via:'sub',url:s.url};break}}
  }else{
   const l=hit(t,own);
   if(l)r={status:'clear',label:l.label,via:'link',url:l.url};
   if(!r&&t.dates){const b=text.filter(b=>/election day|elections?\b|primary|runoff|deadline|early voting|advanced? voting/i.test(b.text)&&!NOT.test(b.text)&&!t.not?.test(b.text)).find(b=>datesIn(b.text).some(d=>Number(d.slice(0,4))>=year));if(b)r={status:'clear',label:cut(b.text),via:'text',url:page.url}}
   if(!r&&t.link&&t.id!=='language'){const b=text.find(b=>(b.heading?b.text.length<=90:b.text.length<=60&&/^[A-Z0-9“"#*(]/.test(b.text))&&t.link.test(b.text)&&!NOT.test(b.text)&&!t.not?.test(b.text));if(b&&key(page.url)&&!generic(t,b.text))r={status:'clear',label:b.text,via:'heading',url:page.url}}
   if(!r&&t.body){const b=text.find(b=>t.body.test(b.text)&&!NOT.test(b.text.slice(0,60))&&!t.not?.test(b.text));if(b)r={status:'clear',label:sentence(b.text,t.body),via:'text',url:page.url}}
   // The link exists but its label ("click here", a bare address) does not say what it is for.
   if(!r&&t.dest){const l=own.find(l=>t.dest.test(l.url));if(l)r={status:'indirect',label:l.label,via:'dest',url:l.url}}
   if(!r&&t.portal&&portal)r={status:'indirect',label:portal.label,via:'portal',url:portal.url};
   if(!r)for(const s of subInfo){
    const x=hit(t,s.links.filter(l=>!homeKeys.has(key(l.url)+'|'+l.label.toLowerCase())&&key(l.url)!==self)),b=t.body&&s.text.find(b=>t.body.test(b.text));
    if(x){r={status:'indirect',label:x.label+' on “'+cut(s.label,50)+'”',via:'sub',url:x.url,page:s.url};break}
    if(b){r={status:'indirect',label:sentence(b.text,t.body),via:'sub',url:s.url};break}
   }
   if(!r&&t.language&&(page.doc.querySelector('#google_translate_element,.goog-te-gadget,.gtranslate_wrapper,[class*="gtranslate"],[id*="translate" i],[class*="translate-" i],[data-translate]')||mine.some(l=>/^(?:translate|languages?|select language|translate (?:page|this page|site))$/i.test(l.label))))r={status:'indirect',label:'A site-wide machine translation menu',via:'widget',url:page.url};
  }
  // A label that names only a past year points a new voter at an old election.
  if(r?.status==='clear'&&(r.via==='link'||r.via==='heading')){const y=(r.label.match(/\b20[0-2]\d\b/g)||[]).map(Number);if(y.length&&Math.max(...y)<year)r.status='outdated'}
  items[t.id]=r||{status:'missing'};
 }
 const all=datesIn(plain).sort(),past=all.filter(d=>d<=today);
 return {items,phone:items.help.via==='text'?items.help.label:null,newestDate:all.filter(d=>Number(d.slice(0,4))<=year+2).pop()||null,lastPast:past.pop()||null,words:plain.split(/\s+/).length};
}
export const score=items=>Math.round(TASKS.reduce((n,t)=>n+POINTS[items[t.id].status],0)/TASKS.length*1000)/10;
