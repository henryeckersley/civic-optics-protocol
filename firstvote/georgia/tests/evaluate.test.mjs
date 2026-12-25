import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {evaluate,score,links,phones,datesIn,TASKS,key} from '../evaluate.mjs';
const doc=(body,head='')=>parseHTML(`<!doctype html><html><head>${head}</head><body><main>${body}</main></body></html>`).document;
const URL_='https://example-county.gov/elections/';
const run=(body,o={})=>evaluate({page:{url:URL_,doc:doc(body,o.head)},today:'2026-12-24',...o});
const status=(body,o)=>Object.fromEntries(Object.entries(run(body,o).items).map(([k,v])=>[k,v.status]));
test('an empty page scores zero and a complete one scores 100',()=>{
 assert.equal(score(run('<h1>Elections</h1><p>Welcome.</p>').items),0);
 const full=`<a href="/r">Register to vote</a><a href="/q">Voter qualifications</a><a href="/s">Check your registration status</a><a href="/p">Find your polling place</a><a href="/e">Early voting</a><a href="/m">Absentee ballots</a><a href="/i">Voter ID</a><a href="/b">Sample ballot</a><a href="/d">2026 election calendar</a><a href="/f">Voting FAQ</a><a href="/es">Español</a><p>100 Main Street. 912-555-0100. vote@example-county.gov</p>`;
 const r=run(full);assert.equal(score(r.items),100,JSON.stringify(r.items));assert.equal(r.phone,'912-555-0100');
});
test('cancelling a registration is never offered as registering',()=>{
 assert.equal(status('<a href="https://cancelmyregistration.sos.ga.gov/s/">Cancel My Voter Registration</a>').register,'missing');
 assert.equal(status('<a href="https://cancelmyregistration.sos.ga.gov/s/">Voter Registration</a>').register,'missing');
});
test('results, candidates, counts and ballot tracking are not voter instructions',()=>{
 const s=status('<a href="/a">Absentee ballot results</a><a href="/b">Candidate qualifying</a><h3>Number of persons who have voted early in person = 9080</h3><a href="/c">Track your absentee ballot</a>');
 assert.equal(s.mail,'missing');assert.equal(s.early,'missing');
});
test('My Voter Page alone is half credit for the tasks it covers',()=>{
 const s=status('<a href="https://mvp.sos.ga.gov/s/">My Voter Page</a>');
 assert.deepEqual([s.status,s.poll,s.ballot,s.register],['indirect','indirect','indirect','missing']);
});
test('a past year in the label is out of date',()=>{assert.equal(status('<a href="/c">2024 election calendar</a>').dates,'outdated');assert.equal(status('<a href="/c">2026 election calendar</a>').dates,'clear')});
test('dead links are ignored so another route can count',()=>{
 const body='<a href="/old">Early voting</a>';assert.equal(status(body).early,'clear');
 assert.equal(status(body,{dead:new Set([key('https://example-county.gov/old')])}).early,'missing');
});
test('poll worker requirements do not answer who can register',()=>{
 const subs=[{url:URL_+'w',label:'Poll Workers',doc:doc('<p>You must be a citizen of the United States.</p>')}];assert.equal(status('<p>Hi</p>',{subs}).eligibility,'missing');
 assert.equal(status('<p>Hi</p>',{subs:[{...subs[0],label:'Voter information'}]}).eligibility,'indirect');
});
test('links honour a base address',()=>{const d=doc('<a href="vote">Vote</a>','<base href="https://example-county.gov/">');assert.equal(links(d,URL_)[0].url,'https://example-county.gov/vote')});
test('phones and dates',()=>{assert.deepEqual(phones('Call (912) 555‑0100 or 555.0100'),['912-555-0100']);assert.deepEqual(datesIn('November 3, 2026 and 5/19/2026'),['2026-11-03','2026-05-19'])});
test('there are twelve tasks, three to a group',()=>{const g={};for(const t of TASKS)g[t.group]=(g[t.group]||0)+1;assert.deepEqual(Object.values(g),[3,3,3,3])});
