#!/usr/bin/env node
// Reads each county's election page, up to 10 pages it links to, and tests the links used as evidence.
// Usage: node scripts/collect.mjs [--cache DIR] [--only fulton,cobb] [--out FILE] [--date YYYY-MM-DD]
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {parseHTML} from 'linkedom';
import {evaluate,score,links,blocks,key,absolute,isState,clean,TASKS,GROUPS,METHOD} from '../evaluate.mjs';
const arg=(n,d)=>{const i=process.argv.indexOf('--'+n);return i<0?d:process.argv[i+1]};
const CACHE=arg('cache'),ONLY=arg('only')?.split(','),OUT=arg('out','firstvote/georgia/index-data.json'),TODAY=arg('date',new Date().toISOString().slice(0,10));
const UA='Mozilla/5.0 (compatible; FirstVoteIndex/4.0; +https://henryeckersley.github.io/civic-optics-protocol/firstvote/)';
const seeds=JSON.parse(await readFile(new URL('../data/seeds.json',import.meta.url)));
if(CACHE)await mkdir(CACHE,{recursive:true});
const memo=new Map(),busy=new Map();
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const WALL=/<title>\s*(?:just a moment|attention required|access denied|request rejected)|_Incapsula_|sucuri_cloudproxy|\/recaptcha\/\?next=|cf-chl-|Pardon Our Interruption/i;
async function raw(url,tries=2){
 const host=new URL(url).hostname;
 // One request at a time per site.
 while(busy.get(host))await busy.get(host);
 let done;busy.set(host,new Promise(r=>done=r));
 try{
  for(let i=0;;i++){
   try{
    const r=await fetch(url,{headers:{'user-agent':UA,accept:'text/html,application/xhtml+xml,*/*;q=0.5'},redirect:'follow',signal:AbortSignal.timeout(15000)});
    const type=r.headers.get('content-type')||'',html=/html|xml|text\/plain/i.test(type);
    let body='';
    if(html){body=(await r.text()).slice(0,3e6)}else await r.body?.cancel();
    const wall=[401,403,429].includes(r.status)||r.status===503||WALL.test(body.slice(0,20000));
    return {status:r.status,url:r.url,type,body,wall,html};
   }catch(e){if(i+1>=tries)return {status:0,url,error:String(e.cause?.code||e.name||e),body:''};await wait(600)}
  }
 }finally{busy.delete(host);done()}
}
async function get(url){
 const k=url;if(memo.has(k))return memo.get(k);
 const p=(async()=>{
  const f=CACHE&&CACHE+'/'+createHash('sha1').update(url).digest('hex')+'.json';
  if(f)try{return JSON.parse(await readFile(f))}catch{}
  const r=await raw(url);if(f)await writeFile(f,JSON.stringify(r));return r;
 })();memo.set(k,p);return p;
}
const parse=h=>parseHTML(/<html/i.test(h)?h:'<html><body>'+h+'</body></html>').document;
const RELEVANT=/vot|elect|ballot|poll|precinct|regist|absentee|advance|early|\bid\b|identif|faq|question|guide|contact|calendar|dates|sample|language/i;
const AVOID=/results?|minutes|agenda|candidate|qualifying|\.(?:pdf|docx?|xlsx?|jpe?g|png|zip)(?:$|\?)|DocumentCenter|AgendaCenter|Calendar\.aspx|CivicAlerts|newsflash|facebook|login|jobs|mailto/i;
const same=(a,b)=>new URL(a).hostname.replace(/^www\./,'')===new URL(b).hostname.replace(/^www\./,'');
// live: opened. dead: the address does not work. unknown: the site refuses automated visits, so nobody can call it dead.
async function linkState(url){
 if(isState(url)){const r=await get(url);return r.status===404||r.status===410?'dead':r.status>=200&&r.status<300?'live':'unknown'}
 const r=await get(url);
 if(r.wall)return 'unknown';
 if(r.status===404||r.status===410)return 'dead';
 if(r.status===0)return /ENOTFOUND/.test(r.error)?'dead':'unknown';
 return r.status<400?(/\b(?:404|page not found|page can(?:'|no)t be found)\b/i.test((r.body.match(/<title>([^<]*)/i)||[])[1]||'')?'dead':'live'):'unknown';
}
const REASON_ORDER=['blocked','needs-browser','unreachable','entry-dead'];
async function readPage(c,entry){
 const e=await get(entry);
 if(e.wall)return {reason:'blocked'};
 if(e.status===404||e.status===410)return {reason:'entry-dead'};
 if(e.status!==200||!e.html)return {reason:'unreachable'};
 const page={url:e.url,doc:parse(e.body)};
 const h=c.home&&key(c.home)!==key(e.url)&&same(c.home,e.url)?await get(c.home):null,hd=h?.status===200&&h.html&&!h.wall?parse(h.body):null;
 const home=hd?links(hd,h.url):[],homeText=new Set(hd?blocks(hd).map(b=>b.text):[]);
 const hk=new Set(home.map(l=>key(l.url))),self=key(e.url),picked=new Map(),all=links(page.doc,e.url);
 for(const l of all){
  if(picked.size>=10)break;const k=key(l.url);
  if(k===self||picked.has(k)||!same(l.url,e.url)||AVOID.test(l.url)||AVOID.test(l.label)||!RELEVANT.test(l.label))continue;
  if(hk.has(k)&&!/vot|elect|ballot|poll|precinct/i.test(l.label))continue;
  picked.set(k,l);
 }
 const subs=(await Promise.all([...picked.values()].map(async l=>{const r=await get(l.url);return r.status===200&&r.html&&!r.wall&&key(r.url)!==self?{url:r.url,label:l.label,doc:parse(r.body)}:null}))).filter(Boolean);
 let res=evaluate({page,home,homeText,subs,today:TODAY});
 if(res.words<25&&all.length<8)return {reason:'needs-browser'};
 // Test every link used as evidence. If one is dead, look again without it: a voter may still get there another way.
 const dead=new Set(),deadLinks=[];
 for(let pass=0;pass<4;pass++){
  let again=false;
  for(const t of TASKS){
   const x=res.items[t.id];if(!x.url||!['link','sub','portal','dest'].includes(x.via))continue;
   x.link=await linkState(x.url);
   if(x.link==='dead'){dead.add(key(x.url));if(!deadLinks.some(d=>d.url===x.url))deadLinks.push({task:t.id,label:x.label,url:x.url,...(x.page?{page:x.page}:{})});again=true}
  }
  if(!again)break;
  res=evaluate({page,home,homeText,subs,today:TODAY,dead});
 }
 for(const d of deadLinks)if(res.items[d.task].status==='missing')res.items[d.task]={status:'broken',label:d.label,via:'link',url:d.url,link:'dead'};
 return {entry:e.url,score:score(res.items),title:clean(page.doc.querySelector('title')?.textContent).slice(0,140),phone:res.phone,newestDate:res.newestDate,pagesRead:1+subs.length,...(deadLinks.length?{deadLinks}:{}),sha256:createHash('sha256').update(e.body).digest('hex'),items:res.items};
}
// A county with more than one election page is scored on its best one.
async function county(c){
 const base={id:c.id,name:c.name,fips:c.fips,population:c.population,home:c.home,entry:c.entry};
 if(!c.entry)return {...base,status:'unscored',reason:c.note};
 const tried=await Promise.all([c.entry,...(c.also||[])].map(u=>readPage(c,u)));
 const good=tried.filter(x=>x.items).sort((a,b)=>b.score-a.score);
 if(good.length)return {...base,status:'scored',...good[0],phone:good[0].phone||good.find(g=>g.phone)?.phone||null};
 return {...base,status:'unscored',reason:REASON_ORDER.find(r=>tried.some(t=>t.reason===r))};
}
const list=seeds.counties.filter(c=>!ONLY||ONLY.includes(c.id)),out=[];let i=0;
await Promise.all(Array.from({length:32},async()=>{while(i<list.length){const n=i++;try{out[n]=await county(list[n])}catch(e){console.error('error',list[n].name,e.message);out[n]={...list[n],status:'unscored',reason:'unreachable'}}}}));
const data={schema:'firstvote-index/4',method:METHOD,date:TODAY,state:'Georgia',populationSource:seeds.population_source,
 groups:GROUPS,tasks:TASKS.map(({id,group,label,state,anchor})=>({id,group,label,state,anchor})),counties:out};
await writeFile(OUT,JSON.stringify(data,null,1)+'\n');
const ok=out.filter(c=>c.status==='scored');
console.log(`scored ${ok.length} of ${out.length}; mean ${(ok.reduce((n,c)=>n+c.score,0)/ok.length).toFixed(1)}`);
const by={};for(const c of out)if(c.status!=='scored')(by[c.reason]??=[]).push(c.name);console.log(by);
for(const t of TASKS){const k={};for(const c of ok)k[c.items[t.id].status]=(k[c.items[t.id].status]||0)+1;console.log(t.id.padEnd(12),JSON.stringify(k))}
