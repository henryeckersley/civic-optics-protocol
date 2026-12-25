import {$,el,svg,nice,copy} from '../dom.mjs';
import {rows,spanish,confirmed,html,text,find,hostOf} from './states-core.mjs';
const [data,map]=await Promise.all(['states.json','us-map.json'].map(f=>fetch(f).then(r=>{if(!r.ok)throw Error(f);return r.json()}))).catch(e=>{$('#findError').textContent='The state list did not load. Reload the page, or go to vote.gov.';document.documentElement.dataset.ready='failed';throw e});
const pageURL=s=>new URL('?state='+s.id,location.origin+location.pathname).href,home=document.title,tip=$('#tip');

// States too small to tap on the map get a labelled button beside it.
function drawMap(){
 const root=svg('svg',{viewBox:'0 0 975 610',role:'group','aria-label':'Map of the United States. The list above has the same choices.'}),small=el('div',{class:'small-states'}),shapes=svg('g'),names=svg('g',{'aria-hidden':'true'});root.append(shapes,names);
 for(const s of data.states){
  const m=map.states[s.name];if(!m)continue;const tiny=m.area<2600&&s.code!=='HI';
  const a=svg('a',{href:'?state='+s.id,tabindex:-1,'data-id':s.id,'aria-label':s.name},svg('path',{d:m.d}));
  if(!tiny){const t=svg('text',{'data-id':s.id,x:({FL:m.c[0]+16,LA:m.c[0]-10,MI:m.c[0]+8,ID:m.c[0]-2,HI:m.c[0]-22})[s.code]??m.c[0],y:(({MI:m.c[1]+16,ID:m.c[1]+18,HI:m.c[1]-10})[s.code]??m.c[1])+6});t.textContent=s.code;names.append(t)}
  a.addEventListener('pointerenter',e=>{if(e.pointerType==='touch')return;tip.textContent=s.name;tip.hidden=false});
  a.addEventListener('pointermove',e=>{tip.style.left=Math.min(e.clientX+14,innerWidth-tip.offsetWidth-8)+'px';tip.style.top=e.clientY+16+'px'});
  a.addEventListener('pointerleave',()=>tip.hidden=true);
  shapes.append(a);if(tiny)small.append(el('a',{href:'?state='+s.id,'data-id':s.id,title:s.name},s.code,el('span',{class:'sr',text:' '+s.name})));
 }
 $('#us').append(root,small);
}
function card(s){
 const list=rows(s);
 const box=el('div',{class:'county sign blue'},el('div',{class:'county-head'},el('h2',{text:s.name}),el('button',{type:'button',class:'no-print',onclick:e=>copy(e.target,pageURL(s)),text:'Copy page link'})));
 if(list.length<3)box.append(el('p',{text:'We have no direct links for every task here. The election office can help with registration, polling places and ID.'}));
 box.append(el('div',{class:'groups'},[list.slice(0,3),list.slice(3)].filter(g=>g.length).map(g=>el('ul',{},g.map(r=>el('li',{},el('a',{href:r.url,target:'_blank',rel:'noopener',text:r.label}),el('span',{class:'l'},el('span',{text:hostOf(r.url)}))))))));
 box.append(el('p',{class:'es',lang:'es'},'¿Prefiere español? ',el('a',{href:spanish(s),target:'_blank',rel:'noopener',hreflang:'es',text:'Cómo inscribirse para votar'}),' (vote.gov)'));
 if(s.id==='georgia')box.append(el('form',{class:'local',action:'georgia/',method:'get'},el('label',{for:'county',text:'Get links from your own county'}),el('div',{class:'field'},el('input',{id:'county',name:'county',autocomplete:'off',placeholder:'Fulton',required:true}),el('button',{type:'submit',text:'Show county links'}))));
 box.append(el('div',{class:'actions'},el('button',{type:'button',onclick:e=>copy(e.target,text(s,pageURL(s))),text:'Copy as text'}),el('button',{type:'button',onclick:e=>copy(e.target,html(s)),text:'Copy as HTML'}),el('button',{type:'button',onclick:()=>print(),text:'Print links'})),
  el('p',{class:'hint no-print'},`Copy the text into a group chat, or the HTML into your school, club or library website. `,confirmed(s,data,nice),' ',/\.(?:gov|us)$/.test(hostOf(s.links.office))&&el('a',{href:'../#'+new URLSearchParams({page:s.links.office,pages:5}),text:'Check how easy this election site is to use'})));
 return box;
}
function choose(s,{push=true,focus=true}={}){
 $('#findError').textContent='';$('#state').removeAttribute('aria-invalid');$('#state').value=s.id;tip.hidden=true;
 for(const a of document.querySelectorAll('#us .on'))a.classList.remove('on');for(const a of document.querySelectorAll(`#us [data-id="${s.id}"]`)){a.classList.add('on');if(a.tagName==='a')a.parentNode.append(a)}
 const box=$('#result');box.replaceChildren(card(s));box.hidden=false;document.title=`Voting in ${s.name}: official links | FirstVote`;
 if(push)history.pushState(null,'','?state='+s.id);
 if(focus){box.focus({preventScroll:true});box.scrollIntoView()}
}
$('#state').append(...data.states.map(s=>el('option',{value:s.id,text:s.name})));drawMap();
$('#find').addEventListener('submit',e=>{e.preventDefault();const s=find(data,$('#state').value);if(s)choose(s);else{$('#findError').textContent='Choose a state from the list, or select one on the map.';$('#state').setAttribute('aria-invalid','true');$('#state').focus()}});
$('#us').addEventListener('click',e=>{const a=e.target.closest('a');if(!a||e.metaKey||e.ctrlKey)return;e.preventDefault();choose(find(data,a.dataset.id))});
function fromURL(o){
 const q=new URLSearchParams(location.search);if(q.has('county')){location.replace('georgia/?county='+encodeURIComponent(q.get('county')));return}
 const s=find(data,q.get('state'));if(s)choose(s,{push:false,...o});else{$('#result').hidden=true;document.title=home;$('#state').value='';for(const a of document.querySelectorAll('#us .on'))a.classList.remove('on')}
}
addEventListener('popstate',()=>fromURL({focus:false}));fromURL({focus:!location.hash});
document.documentElement.dataset.ready='true';
