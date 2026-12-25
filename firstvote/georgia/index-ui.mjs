import {validate,STATUS,REASONS,scored,median,rank,peers,tally,route,gaps,fix,letter,csv,groupScore} from './index-core.mjs';
const $=s=>document.querySelector(s);
const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null||v===false)continue;if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v)}n.append(...kids.filter(k=>k!=null&&k!==false));return n};
const svg=(tag,attrs={},...kids)=>{const n=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.append(...kids);return n};
const num=n=>n.toLocaleString('en-US'),date=s=>new Date(s+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
const kind=s=>s==='clear'?'clear':s==='indirect'||s==='outdated'?'partial':'none';
const STEPS=[[0,'#9db8da','0–19'],[20,'#6f97c8','20–39'],[40,'#4577b3','40–59'],[60,'#1f5a9d','60–79'],[80,'#003f87','80–100']];
const shade=v=>STEPS.findLast(s=>v>=s[0])[1];
const names=a=>a.length<3?a.join(' and '):a.slice(0,-1).join(', ')+' and '+a.at(-1);
const plain=s=>s.toLowerCase().replace(/ county$/,'').replace(/[^a-z]/g,'');
const tip=$('#tip');
function hover(node,text){
 const move=e=>{tip.style.left=Math.max(8,Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8))+'px';tip.style.top=(e.clientY+tip.offsetHeight+28>innerHeight?e.clientY-tip.offsetHeight-12:e.clientY+16)+'px'};
 node.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;tip.textContent=text;tip.hidden=false;move(e)});
 node.addEventListener('pointermove',move);node.addEventListener('pointerleave',()=>tip.hidden=true);
}
async function copy(button,text){
 const was=button.textContent;
 try{await navigator.clipboard.writeText(text);button.textContent='Copied'}catch{button.textContent='Copying is blocked. Select the text instead.'}
 setTimeout(()=>button.textContent=was,2200);
}
const [data,map]=await Promise.all(['index-data.json','map.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()}))).then(([d,m])=>[validate(d),m]).catch(e=>{$('#findError').textContent='The county data did not load. Reload the page, or go to georgia.gov/register-vote.';document.documentElement.dataset.ready='failed';throw e});
const byId=new Map(data.counties.map(c=>[c.id,c])),all=scored(data);
const pageURL=id=>new URL('?county='+id,location.origin+location.pathname).href;

function drawMap(){
 const root=svg('svg',{viewBox:`0 0 ${map.width} ${map.height}`,role:'group','aria-label':'Map of Georgia counties shaded by score. The county table below has the same data.'});
 root.append(svg('defs',{},svg('pattern',{id:'hatch',width:5,height:5,patternUnits:'userSpaceOnUse',patternTransform:'rotate(45)'},svg('rect',{width:5,height:5,fill:'#fff'}),svg('rect',{width:2.2,height:5,fill:'#8b9891'}))));
 for(const c of data.counties){
  const a=svg('a',{href:'?county='+c.id,tabindex:-1,'data-id':c.id,'aria-label':c.name},svg('path',{d:map.counties[c.fips].d,fill:c.status==='scored'?shade(c.score):'url(#hatch)'}));
  a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();choose(c.id)});
  hover(a,c.status==='scored'?`${c.name}: ${c.score} out of 100`:`${c.name}: not scored`);root.append(a);
 }
 $('#map').append(root);
 for(const [,color,label] of STEPS){const i=el('i');i.style.background=color;$('#legend').append(el('span',{},i,label))}
 $('#legend').append(el('span',{},el('i',{class:'hatch'}),'Not scored'));
}
const link=(url,text,name)=>el('a',{href:url,...(url.startsWith('tel:')?{}:{target:'_blank',rel:'noopener'}),'aria-label':name},text);
function voter(c){
 const safe=c.reason!=='site-compromised'&&c.reason!=='site-down',contact=el('p',{class:'contact'});
 if(c.phone)contact.append(el('a',{href:'tel:+1'+c.phone.replace(/\D/g,''),text:'Call '+c.phone}));
 if(c.entry&&safe)contact.append(el('a',{href:c.entry,target:'_blank',rel:'noopener',text:'County election page'}));
 else if(c.home&&safe)contact.append(el('a',{href:c.home,target:'_blank',rel:'noopener',text:'County website'}));
 const groups=el('div',{class:'groups'});
 for(const g of data.groups){
  const ul=el('ul');
  for(const t of data.tasks.filter(t=>t.group===g.id)){const r=route(data,c,t);ul.append(el('li',{},link(r.main.url,t.label),el('span',{class:'l'},el('span',{text:r.main.label}),r.alt&&link(r.alt.url,'or '+r.alt.label.replace(/^(?!My|Georgia)./,x=>x.toLowerCase()),`or ${r.alt.label.replace(/^(?!My|Georgia)./,x=>x.toLowerCase())}: ${t.label}`))))}
  groups.append(el('section',{},el('h3',{text:g.label}),ul));
 }
 const own=data.tasks.filter(t=>route(data,c,t).own).length;
 return el('div',{class:'county sign blue'},el('div',{class:'county-head'},el('div',{},el('h2',{id:'countyName',text:c.name+' County'}),contact),el('button',{type:'button',class:'no-print',onclick:e=>copy(e.target,pageURL(c.id)),text:'Copy link to this page'})),
  c.status!=='scored'&&el('p',{text:REASONS[c.reason]+' These links go to the state instead.'}),groups,
  el('p',{class:'hint',text:(c.status==='scored'?`The county’s page covers ${own} of the 12. Where it does not, the link goes to the state. `:'')+`Links checked ${date(data.date)}. Confirm dates before you rely on them.`}));
}
function office(c){
 if(c.status!=='scored')return null;
 const g=gaps(data,c),f=fix(data,c),near=peers(data,c),mean=median(all.map(x=>x.score)),r=rank(data,c),weakest=[...data.groups].sort((a,b)=>groupScore(data,c,a.id)-groupScore(data,c,b.id))[0];
 const list=el('div');
 for(const {task:t,item:x,worth,how} of g){
  const where=x.page||x.url;
  list.append(el('div',{class:'gap'},el('h4',{},t.label,el('span',{class:'tag'},el('span',{class:'dot '+kind(x.status)}),`${STATUS[x.status].name}, worth ${worth} points`)),el('p',{text:how}),
   x.label&&!/^https?:/.test(x.label)?el('p',{class:'ev'},'We found: “'+x.label+'” ',where&&el('a',{href:where,target:'_blank',rel:'noopener',text:'See it'})):x.url&&el('p',{class:'ev'},'We found ',el('a',{href:x.url,target:'_blank',rel:'noopener',text:'this link'}))));
 }
 const done=data.tasks.filter(t=>c.items[t.id].status==='clear'),proof=el('ul');
 for(const t of done){const x=c.items[t.id];proof.append(el('li',{},t.label+': ',el('a',{href:x.url,target:'_blank',rel:'noopener',text:/^https?:/.test(x.label)?'link':'“'+x.label+'”'})))}
 const deadAll=(c.deadLinks||[]).filter((d,i,a)=>a.findIndex(o=>o.url===d.url)===i);
 const area=el('textarea',{readonly:true,'aria-label':'HTML to paste into the election page',spellcheck:'false'});area.value=f.html;
 const side=el('div',{class:'kit'});
 if(f.count)side.append(el('h3',{text:'Links to paste into the page'}),el('p',{class:'small',text:`Adding these ${f.count} named links would move the score from ${c.score} to about ${f.after}. Check them against your own pages first.`}),area,el('div',{class:'actions'},el('button',{type:'button',onclick:e=>copy(e.target,f.html),text:'Copy HTML'}),el('button',{type:'button',onclick:e=>copy(e.target,letter(data,c,pageURL(c.id))),text:'Copy a note to the office'}),el('button',{type:'button',onclick:()=>print(),text:'Print report'})));
 const body=el('tbody');for(const p of [...near,c].sort((a,b)=>b.score-a.score))body.append(el('tr',{},el('th',{scope:'row'},p===c?el('strong',{text:p.name}):el('a',{href:'?county='+p.id,'data-id':p.id,text:p.name})),el('td',{class:'n',text:p.score}),el('td',{class:'n',text:num(p.population)})));
 side.append(el('div',{class:'peers'},el('h3',{text:'Counties closest in size'}),el('table',{},el('thead',{},el('tr',{},el('th',{scope:'col',text:'County'}),el('th',{scope:'col',class:'n',text:'Score'}),el('th',{scope:'col',class:'n',text:'Population'}))),body)));
 const verdict=`${done.length} of 12 tasks are clear on the page. ${g.length?`The weakest area is ${weakest.label.toLowerCase()}. `:''}It ranks ${r}${all.filter(x=>x.score===c.score).length>1?' (tied)':''} of ${all.length} scored counties; the middle county scores ${mean}.`;
 return el('div',{class:'office'},el('header',{},el('h2',{text:`${c.name}’s election page scores ${c.score} out of 100`}),el('p',{class:'verdict',text:verdict}),el('p',{class:'small'},`We read ${c.pagesRead} ${c.pagesRead===1?'page':'pages'} on ${date(data.date)}, starting at `,el('a',{href:c.entry,target:'_blank',rel:'noopener',text:c.title||c.entry}),'. ',el('a',{href:'../../#page='+encodeURIComponent(c.entry),text:'Check its readability and accessibility'}),'.')),
  el('div',{},g.length?el('h3',{text:g.length===1?'One thing to fix':`${g.length} things to fix, biggest first`}):el('h3',{text:'Nothing to fix on our list'}),list,
   deadAll.length?el('details',{open:true},el('summary',{text:deadAll.length===1?'1 dead link':`${deadAll.length} dead links`}),el('ul',{},...deadAll.map(d=>el('li',{},`“${d.label}” goes to `,el('span',{text:d.url}))))):null,
   done.length?el('details',{},el('summary',{text:`${done.length} clear, with the evidence`}),proof):null),side);
}
function choose(id,{push=true,focus=true}={}){
 const c=byId.get(id);if(!c)return;
 $('#findError').textContent='';$('#county').removeAttribute('aria-invalid');$('#county').value=c.name;tip.hidden=true;
 document.querySelector('#map .on')?.classList.remove('on');const a=document.querySelector(`#map [data-id="${id}"]`);a.classList.add('on');a.parentNode.append(a);
 const box=$('#result');box.replaceChildren(voter(c),...[office(c)].filter(Boolean));box.hidden=false;
 document.title=`Voting in ${c.name} County, Georgia: FirstVote`;
 if(push)history.pushState({id},'','?county='+id);
 if(focus){box.focus({preventScroll:true});box.scrollIntoView()}
}
function find(q){const p=plain(q);if(!p)return null;return data.counties.find(c=>plain(c.name)===p)||(m=>m.length===1?m[0]:null)(data.counties.filter(c=>plain(c.name).startsWith(p)))}
function statewide(){
 const people=all.reduce((n,c)=>n+c.population,0)/data.counties.reduce((n,c)=>n+c.population,0),rows=tally(data).sort((a,b)=>b.clear-a.clear),worst=[...rows].sort((a,b)=>b.none-a.none).slice(0,3);
 $('#swLead').textContent=`We could read ${all.length} of 159 county election pages, serving ${Math.round(people*100)}% of Georgians. The middle one scores ${median(all.map(c=>c.score))} out of 100. We most often could not find ${names(worst.map(t=>({language:'help in another language',guide:'a voter guide or FAQ',eligibility:'who can register',id:'which ID to bring',dates:'election dates'}[t.id]||t.label.toLowerCase())+` (${t.none} counties)`))}.`;
 $('#bars').append(el('div',{class:'legend'},el('span',{},el('span',{class:'dot clear'}),'Clear'),el('span',{},el('span',{class:'dot partial'}),'Hard to spot or out of date'),el('span',{},el('span',{class:'dot none'}),'Not found or dead link')));
 for(const t of rows){
  const track=el('div',{class:'track',role:'img','aria-label':`${t.clear} clear, ${t.partial} hard to spot or out of date, ${t.none} not found, of ${t.total} counties`});
  for(const [k,n,label] of [['clear',t.clear,'clear'],['partial',t.partial,'hard to spot or out of date'],['none',t.none,'not found or dead link']])if(n){const s=el('div',{class:'seg '+k,text:n>=5?n:''});s.style.flex=n+' 0 0';hover(s,`${t.label}: ${n} of ${t.total} counties ${label}`);track.append(s)}
  $('#bars').append(el('div',{class:'row'},el('span',{class:'name',text:t.label}),track));
 }
}
function table(){
 const q=plain($('#filter').value),w=$('#weak').value,s=$('#sort').value,v=c=>c.status==='scored'?c.score:null;
 const list=data.counties.filter(c=>plain(c.name).includes(q)&&(!w||c.items&&c.items[w].status!=='clear')).sort((a,b)=>s==='name'?a.name.localeCompare(b.name):s==='population'?b.population-a.population:(v(a)===null)-(v(b)===null)||(s==='low'?v(a)-v(b):v(b)-v(a))||a.name.localeCompare(b.name));
 $('#count').textContent=`${list.length} ${list.length===1?'county':'counties'}. Each square is one task: filled is clear, half is hard to spot, empty is not found.`;
 $('#rows').replaceChildren(...list.map(c=>{
  const strip=c.status==='scored'?el('span',{class:'strip',role:'img','aria-label':data.tasks.filter(t=>c.items[t.id].status==='clear').length+' of 12 clear'},...data.tasks.map(t=>{const i=el('i',{class:kind(c.items[t.id].status)});hover(i,`${t.label}: ${STATUS[c.items[t.id].status].name.toLowerCase()}`);return i})):el('span',{class:'small',text:{blocked:'Site blocks automated readers','no-page':'No elections page found','no-site':'No county website found','site-down':'Website down','site-compromised':'Website may be compromised','needs-browser':'Page could not be read'}[c.reason]||'Could not be read'});
  return el('tr',{},el('th',{scope:'row'},el('a',{href:'?county='+c.id,'data-id':c.id,text:c.name})),el('td',{class:'n',text:v(c)??'–'}),el('td',{},strip),el('td',{class:'n',text:num(c.population)}));
 }));
}
drawMap();statewide();
$('#names').append(...data.counties.map(c=>el('option',{value:c.name})));
$('#weak').append(...data.tasks.map(t=>el('option',{value:t.id,text:t.label})));
table();for(const id of ['#filter','#weak','#sort'])$(id).addEventListener('input',table);
$('#find').addEventListener('submit',e=>{e.preventDefault();const c=find($('#county').value);if(c)choose(c.id);else{$('#county').setAttribute('aria-invalid','true');$('#county').focus();$('#findError').textContent=$('#county').value.trim()?'No single Georgia county matches that. Pick one from the list or the map.':'Type a county name, or pick one on the map.'}});
$('#county').addEventListener('input',e=>{const v=plain(e.target.value);if(e.inputType==='insertReplacementText'||!e.inputType){const c=data.counties.find(c=>plain(c.name)===v);if(c)choose(c.id)}});
document.addEventListener('click',e=>{const a=e.target.closest?.('td a[data-id],th a[data-id]');if(a&&!e.metaKey&&!e.ctrlKey){e.preventDefault();choose(a.dataset.id)}});
$('#csv').addEventListener('click',()=>{const a=el('a',{href:URL.createObjectURL(new Blob(['\ufeff'+csv(data)],{type:'text/csv'})),download:`firstvote-index-${data.date}.csv`});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
const fromURL=o=>{const q=new URLSearchParams(location.search).get('county'),id=byId.has(q?.toLowerCase())?q.toLowerCase():q&&find(q)?.id;if(id)choose(id,{push:false,...o});else{if(q!==null){$('#county').value=q;$('#findError').textContent=q.trim()?'No single Georgia county matches that. Pick one from the list or the map.':'Type a county name, or pick one on the map.'}$('#result').hidden=true;document.querySelector('#map .on')?.classList.remove('on')}};
addEventListener('popstate',()=>fromURL({focus:false}));fromURL({focus:!location.hash});
document.documentElement.dataset.ready='true';
