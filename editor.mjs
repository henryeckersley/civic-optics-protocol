// "Fix the wording here": the page's own text, marked up, editable, with the score following each change.
import {audit,CHECKS,QUESTIONS,words,sentences,gradeOf} from './checks.mjs';
import {pieces,setPiece,setText,easyFixes,runs,plain,swaps,swap,changeList,source,content,prompt} from './view.mjs';
import {el,icon,many,nice,copy,save} from './dom.mjs';
const states=new WeakMap(),SHOW=80,KEY='civic-optics:edits:';let unsaved=false;
addEventListener('beforeunload',e=>{if(unsaved)e.preventDefault()});
// Edits stay in this browser, so a closed tab does not lose them. Only when that fails does leaving ask first.
const keyOf=u=>KEY+u.replace(/^https?:\/\/(?:www\.)?|\/$/g,'');
function remember(url,s,today){
 try{if(!s.changes.length){localStorage.removeItem(keyOf(url));unsaved=false;return}
  const old=Object.keys(localStorage).filter(k=>k.startsWith(KEY)&&k!==keyOf(url)).map(k=>[JSON.parse(localStorage.getItem(k)).date,k]).sort();while(old.length>7)localStorage.removeItem(old.shift()[1]);
  localStorage.setItem(keyOf(url),JSON.stringify({date:today,changes:s.changes,html:s.doc.documentElement.outerHTML}));unsaved=false}catch{unsaved=true}
}
export function saved(url){try{const d=JSON.parse(localStorage.getItem(keyOf(url)));return d&&typeof d.html==='string'&&Array.isArray(d.changes)?d:null}catch{return null}}

function paint(s,ranges){
 const out=[];let at=0;
 for(const r of runs(s)){
  const a=at,b=at+r.text.length;at=b;if(r.br){out.push(el('br'));continue}
  const cuts=[...new Set([a,b,...ranges.flatMap(x=>[x.s,x.e]).filter(n=>n>a&&n<b)])].sort((x,y)=>x-y),kids=[];
  for(let i=0;i<cuts.length-1;i++){const t=r.text.slice(cuts[i]-a,cuts[i+1]-a),on=[...new Set(ranges.filter(x=>x.s<=cuts[i]&&x.e>=cuts[i+1]).map(x=>x.kind))];kids.push(on.length?el('mark',{class:on.map(k=>'k-'+k).join(' '),text:t}):t)}
  out.push(r.href?el('span',{class:'ln'},kids):r.bold?el('strong',{},kids):el('span',{},kids));
 }
 return out;
}
/* sources: [{url,doc,kind,rendered}]. Returns the section, or null when there is no page to edit. */
export function editor(sources,{today,tested,pick=0,name,parse,draft=false}){
 if(!sources.length)return null;
 let cur=sources[pick]||sources[0],all=false,at=-1;
 const paper=el('div',{class:'paper',tabindex:0,role:'region','aria-label':'Page text'}),live=el('div',{class:'live sign orange'}),status=el('p',{class:'small',role:'status'}),undo=el('button',{type:'button',text:'Undo',onclick:()=>{const h=state().history.pop();if(!h)return;state().doc=h.doc;state().changes=h.changes;remember(cur.url,state(),today);say('Last change undone.');draw()}});
 const state=()=>{if(!states.has(cur))states.set(cur,{doc:cur.doc.cloneNode(true),history:[],changes:[]});return states.get(cur)};
 const check=doc=>audit(doc,{url:cur.url,today,kind:cur.kind,rendered:cur.rendered,tested:tested()});
 const say=t=>status.textContent=t;
 function change(f){const s=state(),keep={doc:s.doc.cloneNode(true),changes:[...s.changes]},made=f(s.doc);if(!made.length)return made;s.history.push(keep);if(s.history.length>30)s.history.shift();s.changes.push(...made);if(cur.sample)unsaved=false;else remember(cur.url,s,today);offer();return made}
 const kept=el('div',{class:'kept'});
 function offer(){
  const d=!draft&&!cur.sample&&!state().changes.length&&saved(cur.url);kept.replaceChildren();kept.hidden=!d;if(!d)return;
  kept.append(el('p',{text:`You left ${many(d.changes.length,'change')} to this page on ${nice(d.date)}.`}),el('div',{class:'row'},el('button',{type:'button',onclick:()=>{const s=state();s.history.push({doc:s.doc,changes:s.changes});s.doc=parse(d.html);s.changes=d.changes;offer();say('Your changes are back.');draw()},text:'Restore changes'}),el('button',{type:'button',class:'link',onclick:()=>{localStorage.removeItem(keyOf(cur.url));offer();say('Old changes deleted.')},text:'Delete them'})));
 }
 const next=el('button',{type:'button',text:'Fix next line',onclick:step});
 const easy=el('button',{type:'button',class:'main',text:'Make easy fixes',onclick:()=>{const m=change(d=>easyFixes(d,cur.url));draw();say(m.length?`Made ${many(m.length,'change')}. Read them before you publish.`:'No easy fixes here. The rest needs your words.')}});

 function draw(focus){
  const s=state(),was=check(cur.doc),now=check(s.doc),acr=now.results.find(r=>r.id==='acronyms').items.map(i=>i.text),list=pieces(s.doc,cur.url,{today,acronyms:acr}),marked=list.filter(x=>x.notes.length),top=paper.scrollTop;
  const shown=all?list:list.slice(0,SHOW);
  paper.replaceChildren(...shown.map(x=>line(x,list.indexOf(x))),...(!all&&list.length>SHOW?[el('button',{type:'button',text:`Show ${list.length-SHOW} more lines`,onclick:()=>{all=true;draw()}})]:[]),...(shown.length?[]:[el('p',{class:'small',text:'This page has no text to edit.'})]));
  paper.scrollTop=top;if(!s.history.length&&document.activeElement===undo)paper.focus({preventScroll:true});undo.hidden=!s.history.length;next.hidden=!marked.some(x=>!x.fixed);side(was,now,s);
  if(focus!=null)(paper.querySelector(`[data-i="${focus}"] button`)||paper).focus({preventScroll:true});
 }
 // Opens the next marked line, in page order, then starts again from the top. A half-typed change is never thrown away.
 function step(){
  const busy=paper.querySelector('.edit[data-dirty]');if(busy){say('Save or cancel this change first.');busy.scrollIntoView({block:'nearest'});busy.querySelector('textarea,input').focus();return}
  const list=pieces(state().doc,cur.url,{today,acronyms:check(state().doc).results.find(r=>r.id==='acronyms').items.map(i=>i.text)}),todo=list.map((x,i)=>x.notes.length&&!x.fixed?i:-1).filter(i=>i>=0);if(!todo.length)return;
  at=todo.find(i=>i>at)??todo[0];if(at>=SHOW)all=true;say('');draw();
  const b=paper.querySelector(`[data-i="${at}"]`);b.querySelector('.nt button').click();b.scrollIntoView({block:'nearest'});
 }
 const ask0=x=>!!x.el&&x.type==='text'&&!!prompt(x.el),generic=x=>/^Name the service here$/.test(x.text);
 function line(x,i){
  const box=el('div',{class:'pc '+(ask0(x)?'ask ':'')+(x.level?'h h'+x.level:x.list?'li':x.cell?'td':''),'data-i':i}),open=()=>{if(!x.fixed)form(box,x,i)};
  const ask=ask0(x),verb=ask||draft&&x.level===1&&generic(x)?'Write this':x.type==='image'?'Describe image':x.type==='field'?'Add label':x.notes.length?'Rewrite':'Edit';
  const body=x.type==='text'?el('div',{class:'tx',onclick:()=>{if(!getSelection().toString())open()}},paint(x.text,x.ranges)):el('div',{class:'tx ph'},x.type==='image'?`Image${x.text?': '+x.text:x.src?', '+x.src.split('/').pop().split('?')[0].slice(0,60):''}`:`Form field${x.hint?', '+x.hint:''}`);
  box.append(body,el('div',{class:'nt'+(x.notes.length?'':' quiet')},x.notes.length?el('span',{text:x.notes.map(n=>/[?.]$/.test(n)?n:n+'.').join(' ')}):null,x.fixed?x.notes.length?el('span',{text:' It holds a picture or form, so edit it in your website editor.'}):null:el('button',{type:'button',class:'link',onclick:open,'aria-label':`${verb}: ${plain(x.text||x.hint||x.src||'').slice(0,60)}`,text:verb})));
  return box;
 }
 function form(box,x,i,added){
  const long=x.type==='text'&&!x.level,id='ed'+i,area=el(long?'textarea':'input',{id,rows:long?Math.min(12,Math.ceil((x.text||'').length/62)+2):null,'aria-describedby':id+'s'}),stat=el('p',{class:'small',id:id+'s'}),chips=el('div',{class:'chips'});const q0=ask0(x)?QUESTIONS.find(q=>q.id===prompt(x.el)):null;area.value=q0||generic(x)?'':x.text||'';
  const level=x.level?el('select',{'aria-label':'Heading level'},[1,2,3,4,5,6].map(n=>el('option',{value:n,selected:n===x.level,text:'Heading '+n}))):null;
  const close=()=>added?box.remove():box.replaceWith(line(x,i));
  const measure=()=>{
   if(x.type==='text'){const t=plain(area.value),ss=sentences(t).filter(q=>words(q).length>3),m=Math.max(0,...ss.map(q=>words(q).length)),n=words(t).length;stat.textContent=x.level?'':ss.length?`Longest sentence: ${m} words${m>25?'. Aim for 25 or fewer':''}. ${n>=20?`Reads at about grade ${Math.round(gradeOf(ss))}.`:''}`:'';
    chips.replaceChildren(...swaps(area.value).flatMap(w=>(w.to?w.to.split(' or '):['']).map(to=>el('button',{type:'button',onclick:()=>{area.value=swap(area.value,w.from,to);f.dataset.dirty='';measure();area.focus()},text:to?`“${w.from}” to “${to}”`:`Cut “${w.from}”`}))))}
   else stat.textContent=x.type==='image'?'Say what the picture tells people. Leave it empty if it is only decoration.':'Say what to type, such as “Permit number.”';
  };
  const done=()=>{
   const v=area.value.trim(),lv=level?+level.value:0;if(x.type!=='image'&&!v||v===(x.text||'')&&lv===(x.level||0)&&x.type!=='image'){close();return}
   if(x.type==='image'&&v===x.text){close();return}
   change(d=>{if(added){const e=d.createElement('p');(added.at||added.root(d)).appendChild(e);setText(e,v)}else{setPiece(x,v,lv);if(draft&&x.level===1)d.title=v}return [{what:added?'New line':x.type==='image'?'Image description':x.type==='field'?'Field label':x.level?'Heading':'Wording',before:added||q0||generic(x)?'Nothing':x.type==='text'?plain(x.text)+(lv!==x.level?` (heading ${x.level})`:''):x.text==null||x.type==='field'?'None':x.text||'Empty',after:(x.type==='text'?plain(v):v||'Empty, marked as decoration')+(x.type==='text'&&lv&&lv!==x.level?` (heading ${lv})`:'')}]});
   say('Change saved here.');draw(added?null:i);
  };
  area.addEventListener('input',()=>{f.dataset.dirty='';measure()});
  const f=el('form',{class:'edit',onsubmit:e=>{e.preventDefault();done()},onkeydown:e=>{if(e.key==='Escape'){e.preventDefault();close();(paper.querySelector(`[data-i="${i}"] button`)||paper).focus()}else if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();done()}}},
   el('label',{for:id,text:added?added.label:q0?q0.q:x.type==='image'?'Image description':x.type==='field'?'Field label':x.level?'Heading':'Text'}),(added||q0)&&el('p',{class:'small',text:added?added.hint:q0.fix}),generic(x)&&el('p',{class:'small',text:'Start with a verb, such as “Get a deck permit.”'}),area,level,stat,chips,/\]\(/.test(x.text||'')&&el('p',{class:'small',text:'Links look like [words](address). Change the words in square brackets.'}),
   el('div',{class:'row'},el('button',{type:'submit',class:'main',text:'Save change'}),el('button',{type:'button',onclick:()=>{close();(paper.querySelector(`[data-i="${i}"] button`)||paper).focus()},text:'Cancel'})));
  box.replaceChildren(f);box.classList.add('open');measure();area.focus();return f;
 }
 function write(q){
  const slot=pieces(state().doc,cur.url,{today}).findIndex(x=>x.type==='text'&&prompt(x.el)===q.id);if(slot>=0){draw();const b=paper.querySelector(`[data-i="${slot}"]`);b.querySelector('button').click();b.scrollIntoView({block:'nearest'});return}
  for(const o of paper.querySelectorAll('.new'))o.remove();const box=el('div',{class:'pc new','data-i':'new'});paper.append(box);
  form(box,{type:'text',text:'',level:0},'new',{label:q.q,hint:q.fix,root:d=>{const l=pieces(d,cur.url,{today}).filter(x=>x.type==='text'&&!x.list&&!x.cell).at(-1);return l?l.el.parentNode:d.body||d.documentElement}});box.scrollIntoView({block:'center'});
 }
 // Questions first, since only a person can write those. Solved ones sink to the end.
 function todo(qs,rows,miss,bad){
  const li=(open,text,act)=>el('li',{class:open?'':'ok'},icon(open?'no':'yes',open?'To do':'Done'),el('span',{text}),act);
  const open=[...qs.filter(miss).map(q=>li(true,q.q,el('button',{type:'button',class:'link',onclick:()=>write(q),'aria-label':'Write answer: '+q.q,text:'Write answer'}))),...rows.filter(bad).map(c=>li(true,c.problem))],done=[...qs.filter(q=>!miss(q)).map(q=>li(false,q.q)),...rows.filter(c=>!bad(c)).map(c=>li(false,c.problem))];
  const more=open.splice(innerWidth<=900?4:5);return [el('ul',{class:'todo'},open),more.length?el('details',{},el('summary',{text:`Show ${more.length} more to do`}),el('ul',{class:'todo'},more)):'',done.length?el('details',{open:done.length<5&&innerWidth>860},el('summary',{text:`${done.length} done`}),el('ul',{class:'todo'},done)):''];
 }
 function side(was,now,s){
  const bad=(a,id)=>{const r=a.results.find(r=>r.id===id);return r.value!=null&&r.value<1},rows=[...CHECKS].sort((a,b)=>b.weight-a.weight).filter(c=>!draft&&bad(was,c.id)||bad(now,c.id)),todoQ=new Set([...s.doc.querySelectorAll('[data-q]')].map(prompt)),miss=(a,q)=>todoQ.has(q.id)||a.questions.some(x=>x.id===q.id&&x.expected&&!x.found),qs=QUESTIONS.filter(q=>miss(was,q)||miss(now,q)),left=rows.filter(c=>bad(now,c.id)).length+qs.filter(q=>miss(now,q)).length;
  const open=qs.filter(q=>miss(now,q)).length,blank=draft&&open>0;
  live.replaceChildren(el('p',{class:'now'},el('b',{text:blank?QUESTIONS.length-open:now.score}),el('span',{text:blank?`of ${QUESTIONS.length} questions answered`:s.changes.length&&!draft?`out of 100, was ${was.score}`:'out of 100'})),el('p',{class:'small',text:blank?'The score appears when all eight are answered.':left?`${many(left,'thing')} still ${left===1?'holds':'hold'} it back`:'Nothing the checks can see holds it back.'}),
   ...todo(qs,rows,q=>miss(now,q),c=>bad(now,c.id)),
   s.changes.length?el('div',{class:'made'},el('details',{},el('summary',{text:`See ${many(s.changes.length,'change')}`}),el('div',{class:'log',tabindex:0,role:'region','aria-label':'Changes'},el('ol',{},s.changes.map(c=>el('li',{},el('b',{text:c.what}),el('span',{class:'d',text:'Before: '+c.before}),el('span',{text:'After: '+c.after})))))),el('div',{class:'row'},el('button',{type:'button',class:'main',onclick:e=>copy(e.target,content(s.doc,cur.url)),text:'Copy page HTML'}),!draft&&el('button',{type:'button',onclick:e=>copy(e.target,changeList(s.changes,cur.url)),text:'Copy change list'}),el('button',{type:'button',onclick:()=>{save(name()+'-edited.html',source(s.doc),'text/html');unsaved=false},text:draft?'Download page':'Download edited page'}))):'');
 }
 const box=el('section',{id:'edit',class:'noprint','aria-labelledby':'eh'},el('h2',{id:'eh',tabindex:-1,text:draft?'Write a new page':'Fix the wording here'}),el('p',{text:draft?'Each part answers a question residents ask. Fill them in, then copy the page into your website editor. Your work stays in this browser.':'This is your page’s text with the problems marked. Rewrite a line and the score follows. Your website does not change until you copy the changes over. Your edits stay in this browser.'}),kept,
  el('div',{class:'tools'},sources.length>1&&el('select',{'aria-label':'Page to edit',onchange:e=>{cur=sources[+e.target.value];all=false;at=-1;paper.scrollTop=0;say('');offer();draw()}},sources.map((s,i)=>el('option',{value:i,selected:s===cur,text:(s.doc.title||s.url).trim().slice(0,70)}))),!draft&&easy,!draft&&next,undo),
  status,el('div',{class:'desk'},el('div',{},paper),live));
 if(draft){const d=saved(cur.url);if(d){const s=state(),blank={doc:s.doc,changes:[]};s.doc=parse(d.html);s.changes=d.changes;say(`Your page from ${nice(d.date)} is back.`);box.querySelector('.tools').append(el('button',{type:'button',onclick:e=>{s.history.push({doc:s.doc,changes:s.changes});s.doc=blank.doc.cloneNode(true);s.changes=[];remember(cur.url,s,today);e.target.remove();say('Started over. Undo brings your page back.');draw()},text:'Start over'}))}}
 offer();draw();return box;
}
