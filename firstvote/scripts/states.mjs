#!/usr/bin/env node
// Builds firstvote/states.json: official voting links for every state, DC and the five territories.
// Links come from USAGov and the National Association of Secretaries of State (Can I Vote).
// FIXES replaces links that lead to the wrong page or to an old address. Each was opened or confirmed by hand.
import {readFile,writeFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
const OUT=new URL('../states.json',import.meta.url),TODAY=new Date().toISOString().slice(0,10);
const PAGES={register:'register-to-vote',status:'voter-registration-status',poll:'find-your-polling-place',mail:'absentee-early-voting',id:'valid-forms-id'};
const SKIP=['Federated States of Micronesia','Republic of Palau'];
const FIXES={
 'Alaska':{mail:'https://www.elections.alaska.gov/voter-information/absentee-and-early-voting/'},
 'Arizona':{id:'https://azsos.gov/elections/voters/voting-elections/id-person-voting'},
 'Colorado':{mail:'https://www.sos.state.co.us/pubs/elections/FAQs/mailBallotsFAQ.html'},
 'District of Columbia':{mail:'https://dcboe.org/voters/casting-your-vote/mail-ballot-request'},
 'Georgia':{office:'https://sos.ga.gov/elections-division-georgia-secretary-states-office',register:'https://georgia.gov/register-vote',status:'https://mvp.sos.ga.gov/s/login/',poll:'https://mvp.sos.ga.gov/s/login/',mail:'https://georgia.gov/vote-absentee-ballot',id:'https://sos.ga.gov/page/georgia-voter-identification-requirements'},
 'American Samoa':{register:'https://vote.gov/register/american-samoa'},
 'Guam':{register:'https://vote.gov/register/guam'},
 'Northern Mariana Islands':{register:'https://vote.gov/register/northern-mariana-islands'},
 'Puerto Rico':{register:'https://vote.gov/register/puerto-rico'},
 'Hawaii':{register:'https://olvr.hawaii.gov/',status:'https://olvr.hawaii.gov/'},
 'Idaho':{id:'https://voteidaho.gov/guide-to-vote-in-person/'},
 'Iowa':{status:'https://sos.iowa.gov/voters/am-i-registered-vote',poll:'https://sos.iowa.gov/voters/am-i-registered-vote',office:'https://sos.iowa.gov/elections-voting'},
 'Kentucky':{poll:'https://vrsws.sos.ky.gov/VIC/'},
 'Louisiana':{office:'https://www.sos.la.gov/elections-voting'},
 'Maine':{office:'https://www.maine.gov/sos/elections-voting'},
 'Maryland':{poll:'https://elections.maryland.gov/voting/where.html',id:'https://elections.maryland.gov/voting/election_day_questions.html'},
 'Michigan':{mail:'https://vote.michigan.gov/Home/VoteAtHome/'},
 'Missouri':{status:'https://voteroutreach.sos.mo.gov/portal/'},
 'New Hampshire':{register:'https://www.sos.nh.gov/elections/register-vote',mail:'https://www.sos.nh.gov/elections/absentee-ballots',poll:'https://app.sos.nh.gov/statelistclerkandpolling',id:'https://www.sos.nh.gov/election-day-voting'},
 'Nevada':{mail:'https://www.nvsos.gov/elections/election-resources/faqs'},
 'New Mexico':{office:'https://www.sos.nm.gov/voting-and-elections/'},
 'New York':{id:'https://elections.ny.gov/voter-registration-process'},
 'North Dakota':{status:null},
 'Ohio':{status:'https://voterlookup.ohiosos.gov/',poll:'https://voterlookup.ohiosos.gov/',office:'https://www.ohiosos.gov/elections/'},
 'Rhode Island':{mail:'https://vote.sos.ri.gov/Voter/VotebyMail'},
 'U.S. Virgin Islands':{register:'https://vote.gov/register/us-virgin-islands'},
 'Utah':{id:'https://vote.utah.gov/voter-id-requirements/'},
 'Vermont':{id:'https://sos.vermont.gov/elections/voters/voter-faqs/'},
 'Virginia':{status:'https://www.elections.virginia.gov/registration/view-your-info/',office:'https://www.elections.virginia.gov/contact-us/'},
 'Wisconsin':{register:'https://elections.wi.gov/Register',status:'https://myvote.wi.gov/en-us/My-Voter-Info',poll:'https://myvote.wi.gov/en-us/find-my-polling-place',mail:'https://myvote.wi.gov/en-us/Vote-Absentee-By-Mail',id:'https://elections.wi.gov/photo-id-frequently-asked-questions'},
 'Washington':{register:'https://www.sos.wa.gov/elections/voters/voter-registration/register-vote-washington'}
};
// These sites refuse automated visits. Each address below came up in a web search on FOUND_DATE with a title that fits the task.
const FOUND_DATE='2026-12-25',FOUND=new Set(`
myvoterportal.alaska.gov elections.alaska.gov/voter-information/absentee-and-early-voting
aselectionoffice.gov gec.guam.gov
vote.gov/register/american-samoa vote.gov/register/guam vote.gov/register/northern-mariana-islands vote.gov/register/puerto-rico vote.gov/register/us-virgin-islands
azsos.gov/elections/voters/registering-vote azsos.gov/elections/voters/voting-elections/id-person-voting my.arizona.vote/wheretovote.aspx?s=individual my.arizona.vote/early/applicationlogin.aspx azsos.gov/elections
mvp.sos.ga.gov/s/login sos.ga.gov/page/georgia-voter-identification-requirements sos.ga.gov/elections-division-georgia-secretary-states-office
sos.iowa.gov/voters/voter-registration sos.iowa.gov/voters/am-i-registered-vote sos.iowa.gov/voters/absentee-voting sos.iowa.gov/voters/voter-id-faq sos.iowa.gov/elections-voting
vrsws.sos.ky.gov/ovrweb vrsws.sos.ky.gov/vic
michigan.gov/sos/elections/voting/register-to-vote mvic.sos.state.mi.us/voter/index vote.michigan.gov/home/voteathome michigan.gov/sos/faqs/elections-and-campaign-finance/elections-and-voting michigan.gov/sos/elections
voteroutreach.sos.mo.gov/portal
sos.nh.gov/elections/register-vote sos.nh.gov/elections/absentee-ballots sos.nh.gov/election-day-voting sos.nh.gov/elections/voters app.sos.nh.gov/statelistclerkandpolling
voterportal.servis.sos.state.nm.us/wheretovote.aspx
voterlookup.elections.ny.gov elections.ny.gov/votingabsentee.html elections.ny.gov/voter-registration-process elections.ny.gov
voterlookup.ohiosos.gov olvr.ohiosos.gov ohiosos.gov/elections/frequently-asked-questions ohiosos.gov/elections
vote.sos.ri.gov vote.sos.ri.gov/home/updatevoterrecord?activeflag=0 vote.sos.ri.gov/home/pollingplaces?activeflag=2 vote.sos.ri.gov/voter/votebymail
elections.virginia.gov/registration/how-to-register elections.virginia.gov/registration/view-your-info vote.elections.virginia.gov/voterinformation/lookup/polling elections.virginia.gov/casting-a-ballot/absentee-voting elections.virginia.gov/contact-us
elections.wi.gov/register myvote.wi.gov/en-us/my-voter-info myvote.wi.gov/en-us/vote-absentee-by-mail elections.wi.gov/photo-id-frequently-asked-questions myvote.wi.gov/en-us/find-my-polling-place myvote.wi.gov/en-us
`.trim().split(/\s+/)),plain=u=>{const x=new URL(u);return (x.hostname.replace(/^www\./,'')+x.pathname.replace(/\/$/,'')+x.search).toLowerCase()};
const UA='Mozilla/5.0 (compatible; FirstVoteIndex/4.0; +https://henryeckersley.github.io/civic-optics-protocol/firstvote/)';
const ask=u=>fetch(u,{headers:{'user-agent':UA,accept:'text/html,*/*;q=.5'},signal:AbortSignal.timeout(15000)});
const page=async u=>{const r=await ask(u);if(!r.ok)throw Error(`${u} returned ${r.status}`);return parseHTML(await r.text()).document};
const tidy=u=>{const x=new URL(u.trim());x.protocol='https:';x.hash=x.hash.startsWith('#:~:')?'':x.hash;return x.href};
const states=new Map();
for(const a of (await page('https://www.usa.gov/state-election-office')).querySelectorAll('main a[href^="http"]')){
 const m=a.textContent.trim().match(/^(.+) \(([A-Z]{2})\)$/);
 if(m&&!SKIP.includes(m[1]))states.set(m[1],{id:m[1].toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,''),name:m[1],code:m[2],links:{office:tidy(a.getAttribute('href'))}});
}
await Promise.all(Object.entries(PAGES).map(async([task,p])=>{
 for(const o of (await page('https://www.nass.org/can-I-vote/'+p)).querySelectorAll('option[value]')){const s=states.get(o.textContent.trim()),v=o.getAttribute('value').trim();if(s&&/^https?:/.test(v))s.links[task]=tidy(v)}
}));
for(const [n,f] of Object.entries(FIXES))for(const [t,u] of Object.entries(f))if(u)states.get(n).links[t]=u;else delete states.get(n).links[t];
const list=[...states.values()].sort((a,b)=>a.name.localeCompare(b.name)),full=list.filter(s=>Object.keys(s.links).length>=5);
if(list.length!==56||full.length!==51)throw Error(`Expected 56 places, 51 with full links. Found ${list.length} and ${full.length}. A source page has changed.`);
// ok: opened. dead: not found. unknown: the site refuses automated visits or did not answer.
const memo=new Map(),test=u=>{if(!memo.has(u))memo.set(u,(async()=>{for(let i=0;;i++)try{const r=await ask(u);if(r.status>=500&&i<2)throw 0;const b=/html/.test(r.headers.get('content-type')||'')?(await r.text()).slice(0,1e5):'';return r.status===404||r.status===410?'dead':r.ok&&!/<title>\s*(?:just a moment|access denied|request rejected)/i.test(b)?'ok':'unknown'}catch{if(i>1)return 'unknown';await new Promise(z=>setTimeout(z,2000*(i+1)))}})());return memo.get(u)};
const jobs=list.flatMap(s=>Object.keys(s.links).map(t=>[s,t])),dead=[];let i=0;
await Promise.all(Array.from({length:32},async()=>{while(i<jobs.length){const [s,t]=jobs[i++],r=await test(s.links[t]);if(r==='ok')(s.opened??=[]).push(t);if(r==='dead')dead.push(`${s.name} ${t}: ${s.links[t]}`)}}));
if(dead.length){console.error('Dead links. Add a replacement to FIXES:\n'+dead.join('\n'));process.exit(1)}
const order=['register','status','poll','mail','id','office'];
await writeFile(OUT,JSON.stringify({date:TODAY,foundDate:FOUND_DATE,states:list.map(s=>({id:s.id,name:s.name,code:s.code,links:Object.fromEntries(order.filter(t=>s.links[t]).map(t=>[t,s.links[t]])),opened:order.filter(t=>s.opened?.includes(t)),found:order.filter(t=>s.links[t]&&!s.opened?.includes(t)&&FOUND.has(plain(s.links[t])))}))},null,1)+'\n');
console.log(`${jobs.length} links for ${list.length} places; ${list.reduce((n,s)=>n+(s.opened?.length||0),0)} opened`);
const rest=list.flatMap(s=>order.filter(t=>s.links[t]&&!s.opened?.includes(t)).map(t=>[s,t])),open=rest.filter(([s,t])=>!FOUND.has(plain(s.links[t])));
console.log(`${rest.length-open.length} more found by web search. Not confirmed: ${open.length}\n${open.map(([s,t])=>`  ${s.name} ${t}: ${s.links[t]}`).join('\n')}`);
