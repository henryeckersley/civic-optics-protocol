// Turns page audits into one report: what to fix first, where, and what changed since last time.
import {CHECKS,CRITERIA,QUESTIONS,BY_HAND,LEVELS,ORDER,KINDS,VERSION,scoreOf,absolute} from './checks.mjs';
const byId=new Map(CHECKS.map(c=>[c.id,c]));
export const band=s=>s>=85?'Works well':s>=70?'Mostly works':s>=55?'Needs work':'Hard to use';
export const pageKey=u=>{try{const x=new URL(u);return x.hostname.replace(/^www\./,'').toLowerCase()+decodeURIComponent(x.pathname).replace(/\/(?:index\.\w+)?$/,'').toLowerCase()+x.search}catch{return String(u)}};
export const path=u=>{try{const x=new URL(u);return (x.pathname+x.search).replace(/\/$/,'')||'/'}catch{return u}};

/* Pages to read next: links in the content first, nearest to the start page, skipping files, news and calendars. */
const SKIP=/\.(?:pdf|docx?|xlsx?|pptx?|jpe?g|png|gif|zip|mp4|ics|xml)(?:$|\?)|\/download(?:$|[/?])|DocumentCenter|AgendaCenter|Calendar\.aspx|CivicAlerts|\/(?:news|events?|calendar|login|signin|search|feed|tag|author|print)(?:\/|\.|$)|[?&](?:print|share|replytocom)=/i;
export function next(page,start,seen,limit){
 const s=new URL(start),dir=s.pathname.replace(/[^/]*$/,''),host=s.hostname.replace(/^www\./,''),out=new Map();
 page.links.forEach((l,i)=>{
  if(!l.url||!l.name||SKIP.test(l.url))return;const u=new URL(l.url),k=pageKey(l.url);
  if(u.hostname.replace(/^www\./,'')!==host||seen.has(k)||out.has(k))return;
  out.set(k,{url:l.url,rank:(l.content?0:1000)+(dir.length>1&&u.pathname.startsWith(dir)?0:200)+i});
 });
 return [...out.values()].sort((a,b)=>a.rank-b.rank).slice(0,limit).map(x=>x.url);
}

/* One row per problem across all pages, ordered by how much it holds people back and how many pages have it. */
export function fixes(pages){
 const out=[],n=pages.length;
 for(const c of CHECKS){
  const hit=pages.map(p=>({p,r:p.results.find(r=>r.id===c.id)})).filter(x=>x.r?.value!=null&&x.r.value<1);if(!hit.length)continue;
  const seen=new Map();
  for(const {p,r} of hit)for(const i of r.items){const k=i.text+'|'+(i.code||i.detail||''),e=seen.get(k)||{...i,pages:[]};e.pages.push(p.url);seen.set(k,e)}
  const items=[...seen.values()].sort((a,b)=>b.pages.length-a.pages.length),shared=items.filter(i=>n>=3&&i.pages.length>=n*.6).length;
  // A page-level setting missing everywhere is a template problem too.
  const template=n>=3&&hit.length>=n*.8&&(shared>0||['zoom','lang','skip','language'].includes(c.id));
  const loss=hit.reduce((t,x)=>t+(1-x.r.value),0);
  // A near miss everywhere is not an emergency, so it drops one level.
  const weight=hit.every(x=>x.r.value===.5)?Math.max(1,c.weight-1):c.weight;
  out.push({id:c.id,type:'check',criterion:c.criterion,weight,level:LEVELS[weight],problem:c.problem,why:c.why,fix:c.fix,wcag:c.wcag||null,pages:hit.map(x=>x.p.url),template,shared,items,snippet:hit.find(x=>x.r.snippet)?.r.snippet||null,notes:hit.map(x=>x.r.note?{url:x.p.url,note:x.r.note}:null).filter(Boolean),impact:weight*weight*loss*(template?1.3:1)});
 }
 for(const q of QUESTIONS){
  const hit=pages.filter(p=>p.questions.some(x=>x.id===q.id&&x.expected&&!x.found));if(!hit.length)continue;
  out.push({id:'q-'+q.id,type:'question',criterion:q.criterion,weight:2,level:LEVELS[2],problem:`Does not seem to answer “${q.q}”`,why:'Residents call, guess or give up when the page does not say.',fix:q.fix,wcag:null,pages:hit.map(p=>p.url),template:false,shared:0,items:[],snippet:null,notes:[],impact:4*hit.length});
 }
 return out.sort((a,b)=>b.weight-a.weight||b.impact-a.impact);
}
export function build(pages,{start,today,skipped=[],hand={},source='web'}={}){
 const scored=pages.map(p=>({...p,...scoreOf(p.results,p.questions,hand)})),scores={};
 for(const c of CRITERIA){const v=scored.map(p=>p.scores[c.id]).filter(x=>x!=null);scores[c.id]=v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null}
 return {schema:'civic-optics/2',version:VERSION,start,date:today,source,score:scored.length?Math.round(scored.reduce((n,p)=>n+p.score,0)/scored.length):0,scores,hand,pages:scored,skipped,fixes:fixes(scored)};
}
export function load(json){
 const r=typeof json==='string'?JSON.parse(json):json;
 if(r?.schema!=='civic-optics/2'||!Array.isArray(r.pages)||!r.pages.length||r.pages.length>200||!/^20\d\d-\d\d-\d\d$/.test(r.date))throw Error('This is not a Civic Optics report file.');
 for(const p of r.pages)if(typeof p.url!=='string'||!Array.isArray(p.results)||!Array.isArray(p.questions))throw Error('This report file is incomplete.');
 // Rebuild from the page results, so an edited file cannot show a score its findings do not support.
 return build(r.pages.map(p=>({...p,results:p.results.filter(x=>byId.has(x.id)).map(x=>({...x,criterion:byId.get(x.id).criterion,weight:byId.get(x.id).weight,value:[0,.5,1].includes(x.value)?x.value:null,items:(x.items||[]).filter(i=>typeof i?.text==='string')})),questions:QUESTIONS.map(q=>{const a=p.questions.find(x=>x.id===q.id)||{};return {id:q.id,q:q.q,criterion:q.criterion,fix:q.fix,expected:!!a.expected,found:!!a.found,quote:typeof a.quote==='string'?a.quote:null}})})),{start:String(r.start),today:r.date,skipped:Array.isArray(r.skipped)?r.skipped:[],hand:Object.fromEntries(BY_HAND.filter(h=>typeof r.hand?.[h.id]==='boolean').map(h=>[h.id,r.hand[h.id]])),source:'file'});
}
// These need a browser or a link test, so a missing result means unknown, not solved.
const MEASURED=new Set(['contrast','smalltext','dead']);
/* Compares only pages present in both reports. */
export function compare(now,before){
 const old=new Map(before.pages.map(p=>[pageKey(p.url),p])),both=now.pages.filter(p=>old.has(pageKey(p.url)));if(!both.length)return null;
 const fixed=[],added=[],bad=(p,id)=>id.startsWith('q-')?p.questions.some(q=>'q-'+q.id===id&&q.expected&&!q.found):p.results.some(r=>r.id===id&&r.value!=null&&r.value<1),known=(p,id)=>id.startsWith('q-')?p.questions.some(q=>'q-'+q.id===id&&q.expected):!MEASURED.has(id)||p.results.some(r=>r.id===id&&r.value!=null);
 const names=new Map([...CHECKS.map(c=>[c.id,c.problem]),...QUESTIONS.map(q=>['q-'+q.id,`Does not seem to answer “${q.q}”`])]);
 for(const p of both){const o=old.get(pageKey(p.url));for(const [id,problem] of names){if(!known(p,id)||!known(o,id))continue;const a=bad(o,id),b=bad(p,id);if(a&&!b)fixed.push({url:p.url,problem});if(!a&&b)added.push({url:p.url,problem})}}
 const mean=l=>Math.round(l.reduce((n,p)=>n+p.score,0)/l.length);
 return {date:before.date,pages:both.length,from:mean(both.map(p=>old.get(pageKey(p.url)))),to:mean(both),fixed,added};
}
const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export function csv(report){
 const rows=[['priority','problem','criterion','page','evidence','detail','how to fix','wcag 2.1','same on most pages']];
 for(const f of report.fixes){
  const crit=CRITERIA.find(c=>c.id===f.criterion).name,w=f.wcag?`${f.wcag.sc} ${f.wcag.name}`:'';
  if(f.items.length)for(const i of f.items)for(const u of f.template&&i.pages.length>=report.pages.length*.6?[report.start]:i.pages)rows.push([f.level,f.problem,crit,u,i.text,i.detail||i.code||'',f.fix,w,i.pages.length>=report.pages.length*.6&&report.pages.length>=3?'yes':'']);
  else for(const u of f.template?[report.start]:f.pages)rows.push([f.level,f.problem,crit,u,'','',f.fix,w,f.template?'yes':'']);
 }
 return rows.map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}
const md=s=>String(s).replace(/([\\`*_[\]<>|])/g,'\\$1');
export function markdown(r,limit=8){
 const out=[`# Civic Optics report: ${md(r.pages[0].title)}`,'',`${r.start}`,'',`**${r.score} out of 100, ${band(r.score).toLowerCase()}.** ${r.pages.length} ${r.pages.length===1?'page':'pages'} checked on ${r.date}.`,'','| Criterion | Score |','|---|---:|',...CRITERIA.map(c=>`| ${c.name} | ${r.scores[c.id]??'–'} |`),''];
 for(const level of ORDER){
  const f=r.fixes.filter(f=>f.level===level);if(!f.length)continue;out.push(`## ${level}`,'');
  for(const x of f){out.push(`### ${md(x.problem)}`,'',`${x.template?'On nearly every page, so probably in the template':`On ${x.pages.length} of ${r.pages.length} ${r.pages.length===1?'page':'pages'}`}. ${x.why} ${md(x.fix)}${x.wcag?` (WCAG ${x.wcag.sc})`:''}`,'');
   for(const i of x.items.slice(0,limit))out.push(`- ${md(i.text)}${i.detail?': '+md(i.detail):''}${r.pages.length>1&&i.pages.length===1?` (${md(path(i.pages[0]))})`:''}`);
   if(x.items.length>limit)out.push(`- and ${x.items.length-limit} more`);
   if(!x.items.length&&!x.template&&r.pages.length>1)for(const u of x.pages.slice(0,limit))out.push(`- ${md(path(u))}`);
   if(x.snippet)out.push('','```html',x.snippet,'```');out.push('')}
 }
 if(r.skipped.length)out.push('## Not checked','',...r.skipped.map(s=>`- ${s.url}: ${s.reason}`),'');
 out.push('Automated checks find some accessibility problems, not all of them. This report is not proof of legal compliance.','');
 return out.join('\n');
}
export {KINDS,absolute};
