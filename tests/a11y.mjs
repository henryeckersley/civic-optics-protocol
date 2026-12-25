// Runs axe on every screen at desktop and phone width. A tool that checks accessibility has to pass it.
import {chromium} from 'playwright-core';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const ROOT=new URL('../',import.meta.url),TYPES={'.html':'text/html','.json':'application/json','.css':'text/css','.mjs':'text/javascript','.svg':'image/svg+xml','.woff2':'font/woff2'},axe=await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'),'utf8');
const app=createServer(async(q,s)=>{let p=new URL(q.url,'http://x').pathname.slice(1);if(!p||p.endsWith('/'))p+='index.html';try{if(p.includes('..'))throw 0;const b=await readFile(new URL(p,ROOT));s.writeHead(200,{'content-type':TYPES[extname(p)]||'text/plain'}).end(b)}catch{s.writeHead(404).end()}});
await new Promise(r=>app.listen(0,'127.0.0.1',r));
const local=process.env.CHROMIUM||'/opt/pw-browsers/chromium',browser=await chromium.launch(existsSync(local)?{executablePath:local}:{}),base=`http://127.0.0.1:${app.address().port}/`;
const report=async p=>{await p.click('#sample');await p.waitForSelector('#edit');await p.click('text=Make easy fixes');await p.locator('.paper button',{hasText:'Rewrite'}).first().click();await p.evaluate(()=>{for(const d of document.querySelectorAll('#report details'))d.open=true})};
const screens={home:[''],report:['',report],'new page':['#new',async p=>{await p.waitForSelector('#edit');await p.locator('.live button').first().click()}],'no state':['firstvote/',p=>p.click('#find button')],state:['firstvote/?state=georgia'],county:['firstvote/georgia/?county=clayton']};
let failed=0;
await Promise.all(Object.entries(screens).flatMap(([name,[path,act]])=>[1280,360].map(async width=>{
 const c=await browser.newContext({viewport:{width,height:900},bypassCSP:true}),p=await c.newPage();await p.goto(base+path);await p.waitForSelector('html[data-ready]');if(act)await act(p);await p.waitForTimeout(300);await p.evaluate(axe);
 const v=(await p.evaluate(()=>axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}))).violations;
 if(v.length)failed++;console.log(`${v.length?'FAIL':'ok  '} ${name} at ${width}`+v.map(x=>`\n     ${x.id}: ${x.nodes.length}, ${x.nodes[0].html.slice(0,160)}`).join(''));await c.close();
})));
await browser.close();app.close();process.exit(failed?1:0);
