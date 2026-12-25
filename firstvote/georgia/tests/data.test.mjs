import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validate,route,fix,csv,peers,rank,letter,scored,gaps} from '../index-core.mjs';
const data=JSON.parse(await readFile(new URL('../index-data.json',import.meta.url))),map=JSON.parse(await readFile(new URL('../map.json',import.meta.url)));
test('the published data is valid and every county is on the map',()=>{validate(data);for(const c of data.counties)assert.ok(map.counties[c.fips],c.id)});
test('validation catches a changed score',()=>{const d=structuredClone(data);scored(d)[0].score+=1;assert.throws(()=>validate(d),/score/)});
test('every county gives a voter a working kind of link for all 12 tasks',()=>{
 for(const c of data.counties)for(const t of data.tasks){const r=route(data,c,t);
  assert.match(r.main.url,/^(?:https?:\/\/|tel:\+1\d{10}$)/,c.id+' '+t.id);assert.ok(r.main.label);
  assert.doesNotMatch(r.main.url,/cancelmyregistration|qualifying-candidate/,c.id);
  if(c.reason==='site-compromised'||c.reason==='site-down')assert.match(new URL(r.main.url).hostname,/georgia\.gov|sos\.ga\.gov$/)}
});
test('dead, outdated and missing items fall back to the state',()=>{
 for(const c of scored(data))for(const t of data.tasks)if(['missing','broken','outdated'].includes(c.items[t.id].status))assert.equal(route(data,c,t).main.url,t.state);
});
test('the fix never lowers a score and escapes county text',()=>{
 for(const c of scored(data)){const f=fix(data,c);assert.ok(f.after>=c.score&&f.after<=100,c.id);assert.doesNotMatch(f.html,/<script|javascript:/i);assert.equal(f.count,(f.html.match(/<li>/g)||[]).length)}
 const c=structuredClone(scored(data).find(c=>fix(data,c).count));c.name='<b>"X"';assert.match(fix(data,c).html,/&lt;b&gt;&quot;X&quot;/);
});
test('points lost add up to the score',()=>{for(const c of scored(data))assert.ok(Math.abs(100-c.score-gaps(data,c).reduce((n,g)=>n+g.worth,0))<.6,c.id)});
test('ranks, peers and the note',()=>{
 const best=scored(data).sort((a,b)=>b.score-a.score)[0];assert.equal(rank(data,best),1);
 const c=data.counties.find(c=>c.id==='clayton'),p=peers(data,c);assert.equal(p.length,5);assert.ok(!p.includes(c));assert.match(letter(data,c,'https://x.test/?county=clayton'),/Clayton County elections page/);
});
test('the CSV has one row per finding and neutralises formulas',()=>{
 const n=scored(data).length;assert.equal(csv(data).trim().split('\r\n').length,1+n*12+159-n);
 const d=structuredClone(data);scored(d)[0].items.register={status:'clear',label:'=HYPERLINK("x")',url:'https://a.gov'};assert.match(csv(d),/"'=HYPERLINK\(""x""\)"/);
});
