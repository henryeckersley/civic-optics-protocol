// Drives the real page. Set CHROMIUM to use an installed browser.
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {extname} from 'node:path';
import {existsSync,mkdirSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
const ROOT=new URL('../../../',import.meta.url),TYPES={'.html':'text/html','.css':'text/css','.mjs':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.woff2':'font/woff2'},local=process.env.CHROMIUM||'/opt/pw-browsers/chromium';
const server=createServer(async(q,s)=>{let p=new URL(q.url,'http://x').pathname.slice(1);if(!p||p.endsWith('/'))p+='index.html';try{if(p.includes('..'))throw 0;const b=await readFile(new URL(p,ROOT));s.writeHead(200,{'content-type':TYPES[extname(p)]||'text/plain'}).end(b)}catch{s.writeHead(404).end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${server.address().port}/firstvote/georgia/`;
const browser=await chromium.launch(existsSync(local)?{executablePath:local}:{}),errors=[];
const open=async(path='',o={})=>{const ctx=await browser.newContext({viewport:{width:1280,height:900},permissions:['clipboard-read','clipboard-write'],...o}),p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>m.type()==='error'&&errors.push(m.text()));await p.goto(base+path);await p.waitForSelector('html[data-ready]');return p};
const checks={
 async 'typing a county shows 12 links and a shareable address'(){const p=await open();await p.fill('#county','fulton county');await p.click('#find button');assert.equal(await p.textContent('#countyName'),'Fulton County');assert.equal(await p.locator('.groups li').count(),12);assert.match(p.url(),/\?county=fulton$/);await p.goBack();assert.ok(await p.isHidden('#result'))},
 async 'the Civic Optics home page leads to a county'(){const p=await open('../../');await p.selectOption('#homeState','georgia');await p.click('#vote button');await p.waitForSelector('.local');await p.fill('#county','ben hill');await p.click('.local button');await p.waitForSelector('#countyName');assert.equal(await p.textContent('#countyName'),'Ben Hill County');await p.click('.bar .brand');await p.waitForSelector('#form')},
 async 'an unknown county explains itself'(){const p=await open();await p.fill('#county','zzz');await p.keyboard.press('Enter');assert.match(await p.textContent('#findError'),/No single Georgia county/);assert.ok(await p.isHidden('#result'))},
 async 'the map selects a county'(){const p=await open();await p.locator('#map [data-id="laurens"] path').click();assert.equal(await p.textContent('#countyName'),'Laurens County');assert.equal(await p.locator('#map .on').count(),1)},
 async 'an office can copy the fix and the note'(){const p=await open('?county=appling');await p.click('text=Copy HTML');assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/Register to vote<\/a>/);await p.click('text=Copy a note to the office');assert.match(await p.evaluate(()=>navigator.clipboard.readText()),/\?county=appling/)},
 async 'a county with a compromised site gets state links only'(){const p=await open('?county=stewart');const h=await p.locator('#result a').evaluateAll(a=>a.map(x=>x.href));assert.equal(h.filter(x=>/stewartcounty/.test(x)).length,0);assert.ok(h.length>=12)},
 async 'the table filters, sorts and exports'(){const p=await open();await p.selectOption('#weak','language');await p.fill('#filter','dou');assert.deepEqual(await p.locator('#rows th').allTextContents(),['Douglas']);await p.selectOption('#weak','');await p.fill('#filter','');await p.selectOption('#sort','population');assert.equal(await p.locator('#rows th').first().textContent(),'Fulton');const [d]=await Promise.all([p.waitForEvent('download'),p.click('#csv')]);assert.match(await readFile(await d.path(),'utf8'),/"county","fips"/)},
 async 'opening a county by link does not make the page jump'(){const p=await open('',{viewport:{width:390,height:800}});await p.addInitScript(()=>{window.shift=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.shift+=e.value}).observe({type:'layout-shift',buffered:true})});await p.goto(p.url().split('?')[0]+'?county=clayton');await p.waitForSelector('#result:visible');await p.waitForTimeout(400);assert.ok(await p.evaluate(()=>window.shift)<.1)},
 async 'nothing overflows on a phone'(){const p=await open('?county=clayton',{viewport:{width:360,height:740}});assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),360)}
};
let failed=0;
await Promise.all(Object.entries(checks).map(async([n,f])=>{try{await f();console.log('ok   '+n)}catch(e){failed++;console.log('FAIL '+n+'\n     '+e.message)}}));
if(process.env.SHOTS){mkdirSync('screenshots',{recursive:true});const p=await open('?county=clayton');await p.screenshot({path:'screenshots/county.png',fullPage:true})}
if(errors.length){failed++;console.log('FAIL browser errors: '+errors.join('; '))}
await browser.close();server.close();process.exit(failed?1:0);
