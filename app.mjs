import {audit,read,hollow,HOLLOW,CHECKS,CRITERIA,QUESTIONS,BY_HAND,ORDER,KINDS,clean} from './checks.mjs';
import {build,next,pageKey,path,csv,markdown,compare,load,band} from './site.mjs';
import {bookmarklet} from './capture.mjs';
import {editor} from './editor.mjs';
import {$,el,icon,nice,many,copy,save} from './dom.mjs';
const API='https://firstvote-index.vercel.app/api/scan?url=',TOOL=location.origin+location.pathname;
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const out=(url,text)=>/^https?:\/\//i.test(url)?el('a',{href:url,target:'_blank',rel:'noopener',text}):document.createTextNode(text);
const parse=h=>new DOMParser().parseFromString(h,'text/html');
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let sources=[],tested=new Map(),report=null,before=null,run=0,depth=1,more=false,peers=[],fetched=false;

async function retrieve(url){
 let r,j;
 for(let i=0;;i++){
  try{r=await fetch(API+encodeURIComponent(url),{signal:AbortSignal.timeout(15000)});j=await r.json();break}catch(e){if(i||e.name==='TimeoutError')return {url,reason:e.name==='TimeoutError'?'Took too long to answer':'Our page reader could not be reached'}}
 }
 if(r.ok&&typeof j.html==='string'&&/^https?:/.test(j.url)){
  if(/<title>\s*(?:just a moment|attention required|access denied|request rejected)|_Incapsula_|Pardon Our Interruption/i.test(j.html.slice(0,20000)))return {url,reason:'The site turns away automated readers',wall:true};
  return {url:j.url,html:j.html};
 }
 const e=String(j.error||'');
 if(/HTTP (?:401|403|429|503)|without a location|turns away/i.test(e))return {url,reason:'The site turns away automated readers',wall:true};
 if(/HTTP (?:404|410)/.test(e))return {url,reason:'Page not found',dead:true};
 if(/not HTML/.test(e))return {url,reason:'Not a web page',file:true};
 if(/exceeds|larger than/.test(e))return {url,reason:'The page is too large for our reader',wall:true};
 if(/supports public HTTPS/.test(e))return {url,reason:'Our reader opens only .gov and state .us addresses',other:true};
 return {url,reason:e||'Could not be read'};
}
const hostOf=u=>new URL(u).hostname.replace(/^www\./,'');
async function pool(list,n,f){let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length)await f(list[i++])}))}
const say=(t,stop,n=0,of=0)=>{$('#progress').textContent=t||'';$('#stop').hidden=!stop;$('#road').hidden=!of;$('#road').replaceChildren(...Array.from({length:of},(_,i)=>el('i',{class:i<n?'on':''})))};
const problem=t=>{$('#error').textContent=t||'';$('#url').toggleAttribute('aria-invalid',!!t)};

const address=v=>{const u=new URL(/^[a-z]+:\/\//i.test(v)?v:'https://'+v);if(!/^https?:$/.test(u.protocol)||!u.hostname.includes('.'))throw 0;u.protocol='https:';return u.href};
/* Reads a page and the pages it links to. Returns null if a newer check has started. */
async function crawl(start,limit,live,step=()=>{}){
 const got=[],skipped=[],links=new Map(),seen=new Set([pageKey(start)]),queue=[start];
 while(queue.length&&got.length<limit){
  const results=await Promise.all(queue.splice(0,Math.min(3,limit-got.length)).map(retrieve));if(!live())return null;
  for(const r of results){
   if(!r.html){if(r.dead)links.set(r.url,'dead');if(!r.file)skipped.push(r);continue}
   const k=pageKey(r.url);if(got.some(g=>pageKey(g.url)===k)||got.length&&hostOf(r.url)!==hostOf(got[0].url))continue;seen.add(k);
   const doc=parse(r.html),page=read(doc,r.url);if(hollow(page,r.html)){skipped.push({url:r.url,reason:HOLLOW,shell:true});links.set(r.url,'ok');continue}got.push({url:r.url,doc});links.set(r.url,'ok');
   for(const u of next(page,got[0].url,seen,limit*2)){if(new URL(u).protocol!=='https:')continue;seen.add(pageKey(u));queue.push(u)}
  }
  step(got.length);
 }
 return {got,skipped,links,more:got.length>=limit&&queue.length>0};
}
async function check(value,limit,others=[]){
 let start;try{start=address(value)}catch{problem('Enter a web address, such as www.yourcity.gov/permits.');$('#url').focus();return}
 problem();const mine=++run;$('#go').disabled=true;$('#report').hidden=true;say('Reading '+new URL(start).hostname+'…',true,0,limit);depth=limit;peers=[];
 try{
  const r=await crawl(start,limit,()=>mine===run,n=>say(`Read ${n} of up to ${limit} pages…`,true,n,limit));if(!r)return;tested=r.links;say(); // Clear the progress line first: if it went after the scroll, it would pull the heading off screen.
  if(!r.got.length){blocked(start,r.skipped[0]);return}
  show(r.got,{skipped:r.skipped,live:true,deeper:r.more&&limit<15});link();
  const lost=[];for(const o of others.slice(0,3)){const t=await addPeer(o);if(t)lost.push(t)}if(lost.length&&mine===run)$('.peer .error').textContent=lost.join(' ');
 }catch(e){console.error(e);problem('Something went wrong while checking that page. Try again, or paste its HTML.')}
 finally{if(mine===run){$('#go').disabled=false;say()}}
}
/* Keeps the address bar shareable: same page, same depth, same comparison. */
function link(){const q=new URLSearchParams({page:report.start,pages:depth});for(const p of peers)q.append('with',p.start);history.replaceState(null,'','#'+q)}
function blocked(url,why){
 const host=new URL(url).hostname.replace(/^www\./,''),phone=matchMedia('(hover:none) and (pointer:coarse)').matches,box=$('#report');report=null;
 const title=why.wall?`${host} blocks automated readers`:why.dead?'That page was not found':why.other?'Our reader opens only .gov and state .us addresses':why.shell?`${host} shows its text only in a browser`:'That page could not be read';
 box.replaceChildren(el('div',{class:'notice sign yellow'},el('div',{},el('h2',{text:title}),el('p',{text:why.dead?'Check the address, or start from the department’s home page.':why.shell?'Our reader saw almost no words there, so a score would be wrong. Check it from your own browser instead.':why.wall||why.other?'You can still check it from your own browser.':why.reason+'. Try again in a minute, or check it from your own browser.'})),!why.dead&&(phone?el('div',{},el('p',{text:'That takes a computer, because you start the check from the bookmarks bar. Copy this link and open it there.'}),el('p',{},el('button',{type:'button',class:'main',onclick:e=>copy(e.target,TOOL+'#page='+encodeURIComponent(url)),text:'Copy check link'}))):el('ol',{},el('li',{},'Drag this to your bookmarks bar: ',mark()),el('li',{},out(url,'Open the page')),el('li',{text:'Click the bookmark. The report opens here.'})))));
 reveal();
}
function mark(){return el('a',{class:'mark',href:bookmarklet(TOOL),draggable:'true',onclick:e=>{e.preventDefault();const b=e.currentTarget;if(!b.nextElementSibling?.matches('.drag'))b.after(el('span',{class:'drag small',role:'status',text:'Drag it to your bookmarks bar, then click it there on the page you want to check.'}))},text:'Check with Civic Optics'})}
function show(list,{skipped=[],rendered=null,live=false}={}){more=!!arguments[1]?.deeper;
 fetched=live; sources=list.map(s=>({...s,rendered:s.rendered||rendered}));before=null;peers=[];
 const key='civic-optics:'+pageKey(list[0].url);refresh({skipped,hand:{}});
 const old=store.get(key);if(old)try{const b=load(old);if(b.date!==report.date)before=b}catch{}
 if(!list[0].sample){const keep=(store.get('civic-optics:recent')||[]).filter(k=>k!==key);keep.unshift(key);for(const k of keep.splice(6))try{localStorage.removeItem(k)}catch{}store.set('civic-optics:recent',keep);if(!old||old.date!==report.date)store.set(key,report)}
 draw();reveal();
}
const testedNow=()=>[...tested.values()].includes('dead')||tested.done?tested:null;
const refresh=o=>{report=build(sources.map(s=>audit(s.doc,{url:s.url,today:today(),kind:s.kind,rendered:s.rendered,tested:testedNow()})),{start:sources[0].url,today:today(),skipped:(o?.skipped||report?.skipped||[]).map(({url,reason})=>({url,reason})),hand:o?.hand||report?.hand||{}})};
const reveal=()=>{const b=$('#report');b.hidden=false;b.focus({preventScroll:true});b.scrollIntoView()};

const stem=()=>`civic-optics-${new URL(report.start).hostname.replace(/^www\./,'')}-${report.date}`;
function sentence(r){
 const top=r.fixes.filter(f=>f.level==='Fix first').length,asked=r.pages.filter(p=>p.questions.some(q=>q.id!=='ask'&&q.expected)),un=QUESTIONS.filter(q=>asked.length&&asked.every(p=>p.questions.some(x=>x.id===q.id&&x.expected&&!x.found))).length;
 return `${band(r.score)}. ${top?`${many(top,'problem')} to fix first`:'Nothing urgent found'}${un?`, and ${many(un,'resident question')} that ${asked.length===1?'the page does not seem':'no service page seems'} to answer`:''}.`;
}
function summary(r){
 const d=before&&compare(r,before);
 return el('div',{class:'sum sign '+(r.score>=70?'':r.score>=55?'yellow':'red')},el('div',{},el('h2',{text:/^(?:home|untitled(?: document)?|index|welcome)$/i.test(r.pages[0].title)?sources[0]?.doc.querySelector('h1')?.textContent.trim().slice(0,90)||(path(r.start)==='/'?new URL(r.start).hostname:path(r.start)):r.pages[0].title}),el('p',{class:'where small'},out(r.start,r.start),`. ${many(r.pages.length,'page')} checked ${nice(r.date)}.`),
   el('p',{class:'score'},String(r.score),el('small',{text:'out of 100'})),el('p',{class:'say',text:sentence(r)}),
   d&&el('p',{class:'delta',text:`Since ${nice(d.date)}: ${d.from===d.to?`no change at ${d.to}`:`${d.from} to ${d.to}`} on ${many(d.pages,'shared page')}, ${d.fixed.length} fixed, ${d.added.length} new.`}),
   el('div',{class:'actions'},sources.length>0&&el('button',{type:'button',class:'main',onclick:()=>{$('#edit').scrollIntoView();$('#eh').focus({preventScroll:true})},text:'Fix the wording'}),sources.length>0&&fetched&&el('button',{type:'button',onclick:e=>copy(e.target,location.href),text:'Copy report link'}),el('details',{class:'saves'},el('summary',{text:'Save report'}),el('div',{},el('button',{type:'button',onclick:()=>{for(const x of document.querySelectorAll('#report details'))x.open=true;print()},text:'Print or save PDF'}),el('button',{type:'button',onclick:()=>save(stem()+'.csv','\ufeff'+csv(report),'text/csv'),text:'Download spreadsheet'}),el('button',{type:'button',onclick:()=>save(stem()+'.md',markdown(report),'text/markdown'),text:'Download report'}),el('button',{type:'button',onclick:()=>save(stem()+'.json',JSON.stringify(report),'application/json'),text:'Save for comparison'}))))),
  el('div',{class:'crit'},CRITERIA.map(c=>{const bar=el('i');bar.style.width=(r.scores[c.id]??0)+'%';return el('div',{},el('span',{},el('b',{text:c.name}),el('span',{class:'small',text:' '+c.ask})),el('span',{class:'v',text:r.scores[c.id]??'–'}),el('span',{class:'m'},bar))})));
}
function questions(r){
 const pages=r.pages.filter(p=>p.kind==='service'),one=r.pages.length===1;
 const box=el('section',{'aria-labelledby':'qh'},el('h2',{id:'qh',text:'Questions residents ask'}));
 if(!pages.length){box.append(el('p',{text:one?`This reads as ${KINDS[r.pages[0].kind]}, so it was not expected to answer these. If people apply, pay or register here, change its type under “Pages.”`:'None of these pages reads as a service page. If people apply, pay or register on one, change its type under “Pages.”'}));return box}
 box.append(el('p',{text:`Looked for on ${one?'this page':many(pages.length,'service page')}. Read each quote: in our tests, about 1 in 5 did not really answer the question.`}));
 box.append(el('ul',{class:'qs'},QUESTIONS.map(q=>{
  const a=pages.map(p=>({p,x:p.questions.find(x=>x.id===q.id)})),yes=a.filter(o=>o.x.found),full=yes.length===a.length,best=yes[0];
  const more=yes.length>1||(!full&&yes.length)?el('details',{},el('summary',{text:`Page by page (${yes.length} of ${a.length})`}),el('ul',{class:'ev'},a.map(o=>el('li',{},out(o.p.url,o.p.title),el('span',{class:'d',text:o.x.found?`“${o.x.quote}”`:'Not found'}))))):null;
  return el('li',{},icon(full?'yes':yes.length?'part':'no',full?'Found':yes.length?'Found on some pages':'Not found'),el('span',{class:'q',text:q.q}),el('div',{},best?el('blockquote',{text:q.id==='ask'?best.x.quote:`“${best.x.quote}”`}):el('span',{class:'miss',text:'Not found. '+q.fix}),best&&!one&&yes.length===1&&el('span',{class:'small'},'On ',out(best.p.url,best.p.title)),more));
 })));
 return box;
}
const evidence=(i,r)=>el('li',{},i.text,i.detail&&el('span',{class:'d',text:i.detail}),i.code&&el('code',{text:i.code}),r.pages.length>1&&el('span',{class:'d'},i.pages.length>=r.pages.length*.6&&r.pages.length>2?`On ${i.pages.length} of ${r.pages.length} pages`:['On ',out(i.pages[0],path(i.pages[0])),i.pages.length>1?` and ${i.pages.length-1} more`:'']));
/* One problem as a message for whoever edits the site. */
const ticket=(f,r)=>`${f.problem}\n${f.template?'On nearly every page, so change the template: '+r.start:f.pages.slice(0,10).join('\n')}\n\nWhy it matters: ${f.why}\nWhat to do: ${f.fix}${f.wcag?`\nWCAG ${f.wcag.sc} ${f.wcag.name}`:''}${f.snippet?'\n\n'+f.snippet:''}${f.items.length?'\n\nWhere:\n'+f.items.slice(0,15).map(i=>`- ${i.text}${i.detail?' ('+i.detail+')':''}`).join('\n')+(f.items.length>15?`\n- and ${f.items.length-15} more`:''):''}\n`;
function fixList(r){
 const list=r.fixes.filter(f=>f.type==='check'),box=el('section',{'aria-labelledby':'fh'},el('h2',{id:'fh',text:list.length?'What to fix, in order':'No problems found by the checks'}));
 for(const level of ORDER){
  const fs=list.filter(f=>f.level===level);if(!fs.length)continue;box.append(el('h3',{class:'level '+['','soon','polish'][ORDER.indexOf(level)],text:level}));
  for(const f of fs){
   const shown=f.items.length<=3?f.items:f.items.slice(0,2),rest=f.items.slice(shown.length);
   box.append(el('article',{class:'fix'},el('div',{class:'top'},el('h4',{text:f.problem}),el('button',{type:'button',class:'link noprint',onclick:e=>copy(e.target,ticket(f,r)),'aria-label':'Copy fix: '+f.problem,text:'Copy fix'})),el('div',{},el('p',{class:'meta'},el('span',{text:CRITERIA.find(c=>c.id===f.criterion).name}),r.pages.length>1&&el('span',{text:f.template?'On nearly every page. Fix it once in the template.':`On ${f.pages.length} of ${r.pages.length} pages`}),f.notes.length===1&&el('span',{text:f.notes[0].note}),f.wcag&&el('a',{href:'https://www.w3.org/WAI/WCAG21/quickref/#'+({'1.1.1':'non-text-content','1.4.3':'contrast-minimum','1.4.4':'resize-text','3.1.1':'language-of-page','2.4.2':'page-titled','1.3.1':'info-and-relationships','2.4.4':'link-purpose-in-context','4.1.2':'name-role-value','2.4.1':'bypass-blocks','3.3.2':'labels-or-instructions'})[f.wcag.sc],target:'_blank',rel:'noopener',text:`WCAG ${f.wcag.sc} ${f.wcag.name}`})),
    el('p',{text:f.why}),el('p',{class:'how',text:f.fix})),el('div',{class:'proof'},f.snippet&&el('pre',{text:f.snippet}),shown.length?el('ul',{class:'ev'},shown.map(i=>evidence(i,r))):null,
    rest.length?el('details',{},el('summary',{text:`Show ${rest.length} more`}),el('ul',{class:'ev'},rest.map(i=>evidence(i,r)))):null,
    !f.items.length&&!f.template&&r.pages.length>1&&el('ul',{class:'ev'},f.pages.map(u=>el('li',{},out(u,path(u))))))));
  }
 }
 const ok=CHECKS.filter(c=>r.pages.some(p=>p.results.find(x=>x.id===c.id)?.value===1)&&!list.some(f=>f.id===c.id));
 if(ok.length)box.append(el('details',{},el('summary',{text:`${many(ok.length,'check')} passed on every page`}),el('ul',{},ok.map(c=>el('li',{text:c.ok})))));
 return box;
}
async function addPeer(value){
 let u;try{u=address(value)}catch{return 'Enter a web address, such as www.nextcity.gov/permits.'}
 if(peers.length>=3)return 'You can compare with up to three sites. Remove one first.';if([report,...peers].some(p=>pageKey(p.start)===pageKey(u)))return 'That page is already here.';
 const mine=run,mainReport=report.start,r=await crawl(u,Math.max(1,Math.min(depth,15)),()=>mine===run&&report.start===mainReport);if(!r)return null;
 if(!r.got.length)return `${new URL(u).hostname}: ${r.skipped[0].reason.toLowerCase()}. Try another site.`;
 if([report,...peers].some(p=>pageKey(p.start)===pageKey(r.got[0].url)))return 'That page is already here.';
 peers.push(build(r.got.map(s=>audit(s.doc,{url:s.url,today:today(),kind:sources.length===1&&r.got.length===1?report.pages[0].kind:undefined,tested:r.links.size&&[...r.links.values()].includes('dead')?r.links:null})),{start:r.got[0].url,today:today()}));
 if(sources.length&&!sources[0].sample)link();const old=$('#compare');if(old)old.replaceWith(compareSites(report));return '';
}
function compareSites(r){
 const all=[r,...peers],msg=el('p',{class:'error',role:'alert'}),input=el('input',{id:'peer',type:'text',inputmode:'url',spellcheck:'false',autocomplete:'off',placeholder:'www.nextcity.gov/permits'}),go=el('button',{type:'submit',text:'Compare sites'});
 const answer=(x,q)=>{const a=x.pages.flatMap(p=>p.questions.filter(z=>z.id===q.id).map(z=>({p,z}))),hit=a.find(o=>o.z.found);return hit?{yes:true,quote:hit.z.quote,url:hit.p.url}:{yes:false,asked:a.some(o=>o.z.expected)}};
 const best=f=>{const v=all.map(f).filter(x=>x!=null);return peers.length&&new Set(v).size>1?Math.max(...v):null},num=(f,m=best(f))=>all.map(x=>el('td',{class:'n'+(f(x)===m?' best':''),text:f(x)??'–'}));
 return el('section',{id:'compare','aria-labelledby':'cmh',class:peers.length?'':'noprint'},el('h2',{id:'cmh',text:'Compare with another site'}),el('p',{text:'See how another office answers the same questions, and borrow its wording. Pick the same kind of page.'}),
  el('form',{class:'peer noprint',onsubmit:async e=>{e.preventDefault();msg.textContent='';go.disabled=true;go.textContent='Reading…';const t=await addPeer(input.value.trim());if(t==='')$(innerWidth<=640?'.vs':'#cmh').scrollIntoView();else if(t){msg.textContent=t;input.focus()}go.disabled=false;go.textContent='Compare sites'}},el('label',{for:'peer',text:'Their web address'}),el('div',{class:'field'},input,go),msg),
  peers.length>0&&el('div',{class:'scroll',tabindex:0,role:'region','aria-label':'Sites side by side'},el('table',{class:'vs n'+all.length},el('thead',{},el('tr',{},el('td'),all.map((x,i)=>el('th',{scope:'col'},out(x.start,/invalid$/.test(new URL(x.start).hostname)?'Your page':hostOf(x.start)),el('span',{class:'small',text:many(x.pages.length,'page')}),i>0&&el('button',{type:'button',class:'link noprint',onclick:()=>{peers.splice(i-1,1);if(sources.length&&!sources[0].sample)link();$('#compare').replaceWith(compareSites(report));$('#peer').focus()},'aria-label':'Remove '+hostOf(x.start),text:'Remove'}))))),
   el('tbody',{},el('tr',{class:'tot'},el('th',{scope:'row',text:'Score'}),num(x=>x.score)),CRITERIA.map(c=>el('tr',{},el('th',{scope:'row',text:c.name}),num(x=>x.scores[c.id]))),el('tr',{},el('th',{scope:'row',text:'Problems to fix first'}),all.map(x=>el('td',{class:'n',text:x.fixes.filter(f=>f.level==='Fix first').length}))),
    QUESTIONS.map(q=>el('tr',{},el('th',{scope:'row',text:q.q}),all.map(x=>{const a=answer(x,q);return el('td',{},el('div',{class:'ans'},icon(a.yes?'yes':'no',a.yes?'Found':'Not found'),a.yes?out(a.url,a.quote):el('span',{class:'small',text:'Not found'})))})))))));
}
function pagesTable(r){
 const live=r.source!=='file',links=live?[...new Set(sources.flatMap(s=>read(s.doc,s.url).links.map(l=>l.url)).filter(u=>u&&!tested.has(u)&&/^https:\/\/[^/]+\.(?:gov|[a-z]{2}\.us)(?:\/|$)/i.test(u)))]:[];
 const box=el('section',{'aria-labelledby':'ph'},el('h2',{id:'ph',text:'Pages'}),el('div',{class:'scroll',tabindex:0,role:'region','aria-label':'Pages checked'},el('table',{},el('thead',{},el('tr',{},...[['Page'],['Score','n'],['Reading grade','n'],['Words','n'],['Type']].map(([t,c])=>el('th',{scope:'col',class:c,text:t})))),el('tbody',{},r.pages.map((p,i)=>{
  const pick=live?el('select',{'aria-label':'Type of '+p.title,onchange:e=>{sources[i].kind=e.target.value;refresh();draw();document.querySelectorAll('td select')[i].focus()}},Object.keys(KINDS).map(k=>el('option',{value:k,selected:k===p.kind,text:{service:'Service',information:'Information',directory:'Links'}[k]}))):KINDS[p.kind];
  return el('tr',{},el('th',{scope:'row'},out(p.url,p.title),el('br'),el('span',{class:'small',text:path(p.url)})),el('td',{class:'n',text:p.score}),el('td',{class:'n',text:p.grade??'–'}),el('td',{class:'n',text:p.words.toLocaleString('en-US')}),el('td',{},pick))})))));
 if(more&&live)box.append(el('p',{class:'noprint'},el('button',{type:'button',id:'deeper',onclick:()=>check(r.start,15,peers.map(p=>p.start)),text:'Read 15 pages'})));
 if(r.skipped.length)box.append(el('details',{},el('summary',{text:`${many(r.skipped.length,'page')} not checked`}),el('ul',{class:'ev'},r.skipped.map(s=>el('li',{},out(s.url,path(s.url)),el('span',{class:'d',text:s.reason}))))));
 if(links.length){const n=Math.min(links.length,40);box.append(el('p',{class:'noprint'},el('button',{type:'button',onclick:async e=>{const b=e.target;b.disabled=true;let k=0;await pool(links.slice(0,n),4,async u=>{const x=await retrieve(u);tested.set(u,x.dead?'dead':x.html||x.file?'ok':'unknown');b.textContent=`Tested ${++k} of ${n}`});tested.done=true;refresh();draw();const f=[...document.querySelectorAll('.fix h4')].find(h=>/go nowhere/.test(h.textContent));if(f)f.scrollIntoView();else{const p=[...document.querySelectorAll('#ph~p')].at(-1)||$('#ph');p.scrollIntoView({block:'center'})}},text:`Test ${n} government links`}),' ',tested.done&&el('span',{class:'small',role:'status',text:`${[...tested.values()].filter(v=>v==='dead').length} dead links so far.`})))}
 else if(tested.done)box.append(el('p',{class:'small',role:'status',text:`All government links tested. ${[...tested.values()].filter(v=>v==='dead').length} dead.`}));
 return box;
}
function byHand(r){
 return el('section',{'aria-labelledby':'hh'},el('h2',{id:'hh',text:'Check these yourself'}),el('p',{text:'Software cannot do these five. Your answers count toward the score.'}),BY_HAND.map(h=>el('fieldset',{class:'hand'},el('legend',{},el('span',{text:h.q})),el('div',{},[[true,'Yes'],[false,'No']].map(([v,t])=>el('label',{},el('input',{type:'radio',name:h.id,checked:r.hand[h.id]===v,onchange:()=>{report=build(report.pages,{start:report.start,today:report.date,skipped:report.skipped,hand:{...report.hand,[h.id]:v},source:report.source});draw();document.querySelector(`input[name="${h.id}"]:checked`).focus()}}),t))))));
}
function changes(r){
 const d=before&&compare(r,before);if(!d||!d.fixed.length&&!d.added.length)return null;
 const list=(t,a)=>a.length?el('details',{open:a.length<8},el('summary',{text:`${t} (${a.length})`}),el('ul',{class:'ev'},a.map(x=>el('li',{},x.problem,el('span',{class:'d'},out(x.url,path(x.url))))))):null;
 return el('section',{'aria-labelledby':'ch'},el('h2',{id:'ch',text:'Since '+nice(d.date)}),list('Fixed',d.fixed),list('New',d.added));
}
// Georgia county election offices also have a FirstVote report on the 12 voting tasks.
async function county(r){
 const host=hostOf(r.start),home=r.pages.map(p=>p.title).join(' ');if(!/georgia|\bga\b|ga\.(?:gov|us)|county/i.test(host+' '+home)||r.source==='file')return;
 const d=await (county.data??=fetch('firstvote/georgia/index-data.json').then(x=>x.ok?x.json():null).catch(()=>null)),c=d?.counties.find(c=>[c.entry,c.home].some(u=>u&&hostOf(u)===host));
 if(!c||r!==report||document.querySelector('.sum .county'))return;
 const gone=c.items?d.tasks.filter(t=>['missing','broken'].includes(c.items[t.id].status)).length:0;
 $('.sum .actions').before(el('p',{class:'county'},`This is ${c.name} County, Georgia. `,el('a',{href:'firstvote/georgia/?county='+c.id,text:c.items?(gone?`See the ${many(gone,'voting task')} its election page is missing`:'See its voting task report'):'See its voting links'}),'.'));
}
/* A report runs long, so its parts stay one tap away. */
let watch;
function jump(r){
 const n=r.fixes.filter(f=>f.type==='check').length,bar=el('nav',{class:'jump noprint','aria-label':'Parts of this report'});
 for(const [id,t] of [['qh','Questions'],['eh','Wording'],['fh',n?`Fixes (${n})`:'Fixes'],['cmh','Compare'],['ph','Pages'],['hh','Your checks']])bar.append(el('button',{type:'button','data-to':id,onclick:()=>{const h=$('#'+id);h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView()},text:t}));
 return bar;
}
function follow(){
 watch?.disconnect();const bar=$('.jump');if(!bar)return;const heads=[];
 for(const b of [...bar.children]){const h=$('#'+b.dataset.to);if(h)heads.push([b,h.closest('section')]);else b.remove()}
 watch=new IntersectionObserver(()=>{let on=null;for(const [b,s] of heads)if(s.getBoundingClientRect().top<innerHeight*.35)on=b;
  for(const [b] of heads)if(b===on){if(!b.hasAttribute('aria-current')){b.setAttribute('aria-current','true');bar.scrollTo({left:b.offsetLeft-bar.clientWidth/2+b.offsetWidth/2})}}else b.removeAttribute('aria-current')},{rootMargin:'0px 0px -65% 0px',threshold:[0,.01]});
 for(const [,s] of heads)watch.observe(s);
}
function draw(){county(report);$('#report').replaceChildren(...[summary(report),jump(report),changes(report),questions(report),editor(sources,{today:today(),tested:testedNow,parse,pick:Math.max(0,report.pages.reduce((b,p,i,a)=>p.kind==='service'&&(b<0||p.score<a[b].score)?i:b,-1)),name:stem}),fixList(report),compareSites(report),pagesTable(report),byHand(report)].filter(Boolean));follow()}

$('#form').addEventListener('submit',e=>{e.preventDefault();check($('#url').value.trim(),5)});
$('#stop').addEventListener('click',()=>{run++;$('#go').disabled=false;say('Stopped.');$('#url').focus()});
$('#sample').addEventListener('click',async()=>{const r=await fetch('example/permit.html').catch(()=>null);if(!r?.ok)return problem('The sample did not load. Reload the page.');run++;tested=new Map();show([{url:'https://www.example.gov/permits/residential',doc:parse(await r.text()),sample:true,kind:'service'}])});
$('#pasteOpen').addEventListener('click',()=>{$('#paste').hidden=false;$('#html').focus()});
$('#paste').addEventListener('submit',e=>{e.preventDefault();const h=$('#html').value;if(!/<\w+[\s>]/.test(h))return problem('That does not look like HTML. In your browser, use “View page source” and copy all of it.');problem();run++;let u='https://pasted.invalid/';try{const v=$('#url').value.trim();if(v)u=new URL(/^https?:/i.test(v)?v:'https://'+v).href}catch{}tested=new Map();show([{url:u,doc:parse(h)}])});
$('#open').addEventListener('change',e=>{openFile(e.target.files[0]);e.target.value=''});
$('#mark').replaceWith(mark());
$('#copyMark').addEventListener('click',e=>copy(e.target,bookmarklet(TOOL)));
$('#checkCount').textContent=CHECKS.length;
$('#rubric tbody').append(...CRITERIA.map(c=>el('tr',{},el('th',{scope:'row',text:c.name}),el('td',{class:'n',text:c.weight+'%'}),el('td',{text:[...CHECKS.filter(k=>k.criterion===c.id).map(k=>k.ok),...QUESTIONS.filter(q=>q.criterion===c.id).map(q=>`Answers “${q.q}”`)].map(t=>t+(t.endsWith('?”')?'':'.')).join(' ')}))));

/* A new page from the questions residents ask. Unfinished work comes back by itself. */
async function draft(){
 const r=await fetch('example/new.html').catch(()=>null);if(!r?.ok)return problem('The new page did not load. Reload and try again.');
 run++;problem();report=null;sources=[];peers=[];const box=$('#report'),url='https://draft.invalid/';
 box.replaceChildren(editor([{url,doc:parse(await r.text()),kind:'service'}],{today:today(),tested:()=>null,name:()=>'new-page',parse,draft:true}));history.replaceState(null,'','#new');reveal();
}
$('#new').addEventListener('click',draft);
/* A page saved from the browser, or a report saved from here. */
async function openFile(f){
 if(!f)return;const text=await f.text();
 if(/\.html?$/i.test(f.name)||/^\s*<(?:!doctype|html)/i.test(text)){const was=text.match(/<!-- saved from url=\(\d+\)(https?:\S+) -->/)?.[1]||parse(text).querySelector('link[rel="canonical"]')?.getAttribute('href');let u='https://pasted.invalid/';try{u=address(was||'')}catch{}problem();run++;tested=new Map();show([{url:u,doc:parse(text)}]);return}
 try{const old=load(text);if(report&&report.source!=='file'&&compare(report,old)){before=old;draw()}else{report=old;before=null;sources=[];peers=[];tested=new Map();draw()}problem();reveal()}catch(x){problem(x instanceof SyntaxError?'That file is not a web page or a Civic Optics report.':x.message)}
}
addEventListener('dragover',e=>{if([...e.dataTransfer.types].includes('Files'))e.preventDefault()});
addEventListener('drop',e=>{if(e.dataTransfer.files.length){e.preventDefault();openFile(e.dataTransfer.files[0])}});
/* The second sign on the first screen: what a resident gets from each official line. It turns for a click, not for the keyboard. */
{const box=$('#optic'),lens=$('#lens'),lines=[...box.querySelectorAll('button')],still=matchMedia('(prefers-reduced-motion: reduce)');let on;
 const look=(b,turn)=>{if(b===on)return;on=b;for(const l of lines){l.classList.toggle('on',l===b);l.setAttribute('aria-pressed',l===b)}lens.textContent=b.dataset.plain;lens.className='sign '+(b.dataset.sign||'');
  if(turn&&!still.matches)lens.animate([{transform:'perspective(1100px) rotateX(-86deg)'},{transform:'perspective(1100px) rotateX(0)'}],{duration:280,easing:'cubic-bezier(.23,1,.32,1)'})};
 for(const l of lines){l.addEventListener('focus',()=>{if(l.matches(':focus-visible'))look(l)});l.addEventListener('click',e=>look(l,e.detail>0))}look(lines[0])}

function receive(){
 if(!window.opener){problem('No page arrived. Go back to the page and click the bookmark again.');return}
 say('Waiting for the page…');const late=setTimeout(()=>{say();problem('No page arrived. Some websites block this. Use “View page source” there, copy it, and paste it here.')},8000);
 addEventListener('message',function got(e){
  const d=e.data;if(e.source!==window.opener||d?.type!=='civic-optics-page'||typeof d.html!=='string'||d.html.length>2e7||typeof d.url!=='string')return;
  let u;try{u=new URL(d.url);if(!/^https?:$/.test(u.protocol)||u.origin!==e.origin)return}catch{return}
  removeEventListener('message',got);clearTimeout(late);say();history.replaceState(null,'',location.pathname);$('#url').value=u.href;
  const list=(a,f)=>Array.isArray(a)?a.filter(x=>x&&typeof x.text==='string'&&f(x)).slice(0,25):[];
  tested=new Map();show([{url:u.href,doc:parse(d.html),rendered:{contrast:list(d.rendered?.contrast,x=>Number.isFinite(x.ratio)&&/^#\w{6}$/.test(x.fg)&&/^#\w{6}$/.test(x.bg)),small:list(d.rendered?.small,x=>Number.isFinite(x.size))}}]);
 });
 window.opener.postMessage('civic-optics-ready','*');
}
if(location.hash==='#capture')receive();
else if(location.hash==='#new')draft();
else{const h=new URLSearchParams(location.hash.slice(1)),u=h.get('page');if(u){const n=[1,5,15].includes(+h.get('pages'))?+h.get('pages'):5;$('#url').value=u;check(u,n,h.getAll('with'))}}
document.documentElement.dataset.ready='true';
