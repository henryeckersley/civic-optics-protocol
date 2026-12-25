#!/usr/bin/env node
// civic-optics URL [--pages 10] [--links] [--json FILE] [--csv FILE] [--md FILE] [--compare OLD.json] [--fail-under 70] [--kind service]
import {writeFile,readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {pathToFileURL} from 'node:url';
import {parseHTML} from 'linkedom';
import {audit,read,hollow,HOLLOW,CRITERIA} from './checks.mjs';
import {build,next,pageKey,csv,markdown,compare,load,band,path} from './site.mjs';
const UA='Mozilla/5.0 (compatible; CivicOptics/2.0; +https://henryeckersley.github.io/civic-optics-protocol/)';
const WALL=/<title>\s*(?:just a moment|attention required|access denied|request rejected)|_Incapsula_|sucuri_cloudproxy|\/recaptcha\/\?next=|Pardon Our Interruption/i;
const HELP=`Checks whether residents can read, trust and act on government web pages.

  civic-optics https://www.example.gov/permits --pages 10

  --pages N        pages to read, starting from the address (default 5, most 100)
  --links          also test the links on each page
  --kind KIND      treat every page as service, information or directory
  --json FILE      save the full report; open it later at the website or with --compare
  --csv FILE       save one row per problem, for a spreadsheet or ticket system
  --md FILE        save a written report
  --compare FILE   show what changed since an earlier --json report
  --fail-under N   exit with status 1 if the score is below N`;
export async function get(url){
 try{
  const r=await fetch(url,{headers:{'user-agent':UA,accept:'text/html,*/*;q=0.5'},signal:AbortSignal.timeout(15000)}),html=/html|text\/plain/i.test(r.headers.get('content-type')||'');
  const body=html?(await r.text()).slice(0,3e6):(await r.body?.cancel(),'');
  if([401,403,429,503].includes(r.status)||WALL.test(body.slice(0,20000)))return {url,reason:'The site turns away automated readers'};
  if(!r.ok)return {url,reason:'HTTP '+r.status,dead:r.status===404||r.status===410};
  return html?{url:r.url,html:body}:{url,reason:'Not a web page'};
 }catch(e){const c=e.cause?.code||e.name;return {url,reason:c==='TimeoutError'?'Took longer than 15 seconds':'Could not connect ('+c+')',dead:c==='ENOTFOUND'}}
}
export const parse=h=>parseHTML(/<html/i.test(h)?h:'<!doctype html><html><head></head><body>'+h+'</body></html>').document;
const hostOf=u=>new URL(u).hostname.replace(/^www\./,'');
async function pool(list,n,f){const out=[];let i=0;await Promise.all(Array.from({length:Math.min(n,list.length)},async()=>{while(i<list.length){const k=i++;out[k]=await f(list[k],k)}}));return out}
export async function crawl(start,{pages=5,links=false,kind,today=new Date().toISOString().slice(0,10),log=()=>{}}={}){
 const seen=new Set([pageKey(start)]),got=[],skipped=[],tested=new Map();let queue=[start];
 while(queue.length&&got.length<pages){
  const batch=queue.splice(0,Math.min(4,pages-got.length));
  for(const r of await pool(batch,4,get)){
   if(!r.html){if(r.dead)tested.set(r.url,'dead');if(r.reason==='Not a web page')continue;skipped.push({url:r.url,reason:r.reason});log('  skipped '+path(r.url)+': '+r.reason);continue}
   const k=pageKey(r.url);if(got.some(g=>pageKey(g.url)===k)||got.length&&hostOf(r.url)!==hostOf(got[0].url))continue;seen.add(k);
   const page={url:r.url,doc:parse(r.html)};page.read=read(page.doc,page.url);if(hollow(page.read,r.html)){skipped.push({url:r.url,reason:HOLLOW});tested.set(r.url,'ok');log('  skipped '+path(r.url)+': '+HOLLOW);continue}got.push(page);tested.set(r.url,'ok');log('  read '+path(r.url));
   for(const u of next(page.read,got[0].url,seen,pages*2)){seen.add(pageKey(u));queue.push(u)}
  }
 }
 if(links){
  const todo=[...new Set(got.flatMap(g=>g.read.links.map(l=>l.url)).filter(u=>u&&!tested.has(u)))].slice(0,400);log(`  testing ${todo.length} links`);
  const hosts=Map.groupBy(todo,u=>new URL(u).hostname);
  await pool([...hosts.values()],8,h=>pool(h,3,async u=>{const r=await get(u);tested.set(u,r.dead?'dead':r.html||r.reason==='Not a web page'?'ok':'unknown')}));
 }
 if(!got.length)throw Error(skipped[0]?.reason||'No page could be read');
 return build(got.map(g=>audit(g.doc,{url:g.url,today,kind,tested:links||[...tested.values()].includes('dead')?tested:null})),{start:got[0].url,today,skipped,source:'cli'});
}
async function main(){
 let a;try{a=parseArgs({allowPositionals:true,options:{pages:{type:'string',default:'5'},links:{type:'boolean'},kind:{type:'string'},json:{type:'string'},csv:{type:'string'},md:{type:'string'},compare:{type:'string'},'fail-under':{type:'string'},help:{type:'boolean',short:'h'}}})}catch(e){console.error(e.message+'\n\n'+HELP);return 2}
 const o=a.values;if(o.help||!a.positionals.length){console.log(HELP);return o.help?0:2}
 let start;try{start=new URL(/^https?:\/\//i.test(a.positionals[0])?a.positionals[0]:'https://'+a.positionals[0]).href}catch{console.error('That is not a web address: '+a.positionals[0]);return 2}
 const pages=Number(o.pages),floor=o['fail-under']==null?null:Number(o['fail-under']);
 if(!Number.isInteger(pages)||pages<1||pages>100||floor!=null&&!(floor>=0&&floor<=100)||o.kind&&!['service','information','directory'].includes(o.kind)){console.error(HELP);return 2}
 const before=o.compare?load(await readFile(o.compare,'utf8')):null;
 console.log('Checking '+start);const r=await crawl(start,{pages,links:o.links,kind:o.kind,log:console.log});
 console.log(`\n${r.score} out of 100: ${band(r.score).toLowerCase()} (${r.pages.length} ${r.pages.length===1?'page':'pages'})`);
 console.log(CRITERIA.map(c=>`  ${c.name.padEnd(18)}${r.scores[c.id]??'–'}`).join('\n')+'\n');
 for(const f of r.fixes.slice(0,12))console.log(`${f.level.padEnd(10)} ${f.problem} (${f.template?'every page':f.pages.length+' of '+r.pages.length})`);
 if(r.fixes.length>12)console.log(`           and ${r.fixes.length-12} more`);
 if(before){const d=compare(r,before);console.log(d?`\nSince ${d.date}: ${d.from} to ${d.to} on ${d.pages} shared pages, ${d.fixed.length} fixed, ${d.added.length} new`:'\nThe earlier report has none of these pages.')}
 if(o.json)await writeFile(o.json,JSON.stringify(r,null,1)+'\n');if(o.csv)await writeFile(o.csv,'\ufeff'+csv(r));if(o.md)await writeFile(o.md,markdown(r));
 if(floor!=null&&r.score<floor){console.error(`\nBelow ${floor}.`);return 1}
 return 0;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(await import('node:fs').then(f=>f.realpathSync(process.argv[1]))).href)main().then(c=>process.exitCode=c,e=>{console.error(e.message);process.exitCode=2});
