// Drives the real page. Set CHROMIUM to use an installed browser.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {extname} from 'node:path';
import {existsSync,mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
const ROOT=new URL('../../',import.meta.url),TYPES={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'},local=process.env.CHROMIUM||'/opt/pw-browsers/chromium';
const server=createServer(async(q,s)=>{let p=new URL(q.url,'http://x').pathname.slice(1);if(!p||p.endsWith('/'))p+='index.html';try{if(p.includes('..'))throw 0;const b=await readFile(new URL(p,ROOT));s.writeHead(200,{'content-type':TYPES[extname(p)]||'text/plain'}).end(b)}catch{s.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/firstvote/`;
const browser=await chromium.launch(existsSync(local)?{executablePath:local}:{}),errors=[];
const open=async(path='',o={})=>{const ctx=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write'],...o}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));await p.goto(base+path);await p.waitForSelector('html[data-ready]');return p};
const checks={
 async 'choosing a state shows its links and a shareable address'(){const p=await open();await p.selectOption('#state','ohio');await p.click('#find button');assert.equal(await p.textContent('#result h2'),'Ohio');assert.equal(await p.locator('.groups li').count(),6);assert.match(p.url(),/\?state=ohio$/);assert.match(await p.title(),/Voting in Ohio/)},
 async 'the map and the small-state buttons select a state'(){const p=await open();await p.locator('#us [data-id="texas"] path').click();assert.equal(await p.textContent('#result h2'),'Texas');await p.click('.small-states [data-id="rhode-island"]');assert.equal(await p.textContent('#result h2'),'Rhode Island');assert.equal(await p.inputValue('#state'),'rhode-island');await p.goBack();assert.equal(await p.textContent('#result h2'),'Texas')},
 async 'no choice is explained'(){const p=await open();await p.click('#find button');assert.match(await p.textContent('#findError'),/Choose a state/);assert.ok(await p.isHidden('#result'))},
 async 'Georgia leads on to a county'(){const p=await open('?state=GA');await p.fill('#county','Fulton');await p.click('.local button');await p.waitForSelector('#countyName');assert.equal(await p.textContent('#countyName'),'Fulton County')},
 async 'old county addresses still work'(){const p=await open('?county=clayton');await p.waitForURL(/georgia\/\?county=clayton/);await p.waitForSelector('#countyName')},
 async 'North Dakota and Guam say what is different'(){const p=await open('?state=north-dakota');assert.match(await p.textContent('#result'),/no registration needed/);const q=await open('?state=guam');assert.match(await q.textContent('#result'),/no direct links for every task/)},
 async 'links copy as text and as HTML'(){const p=await open('?state=iowa');await p.click('text=Copy as text');assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/^Voting in Iowa[\s\S]*Register to vote: https/);await p.click('text=Copy as HTML');assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/<li><a href="https/)},
 async 'opening a state by link does not make the page jump'(){const p=await open('',{viewport:{width:390,height:800}});await p.addInitScript(()=>{window.shift=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shift+=e.value}).observe({type:'layout-shift',buffered:true})});await p.goto(p.url().split('?')[0]+'?state=ohio');await p.waitForSelector('#result:visible');await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>window.shift)<.1)},
 async 'nothing overflows on a phone'(){const p=await open('?state=georgia',{viewport:{width:360,height:740}});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360)}
};
let failed=0;
await Promise.all(Object.entries(checks).map(async([n,f])=>{try{await f();console.log('ok   '+n)}catch(e){failed++;console.log('FAIL '+n+'\n     '+e.message)}}));
if(process.env.SHOTS){mkdirSync('screenshots',{recursive:true});const p=await open('?state=ohio');await p.screenshot({path:'screenshots/state.png',fullPage:true})}
if(errors.length){failed++;console.log('FAIL browser errors: '+errors.join('; '))}
await browser.close();server.close();process.exit(failed?1:0);
