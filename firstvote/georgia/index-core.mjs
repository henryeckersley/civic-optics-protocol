// Everything the page and the exports compute from index-data.json. No DOM here.
export const POINTS=Object.freeze({clear:1,indirect:.5,outdated:.5,broken:0,missing:0});
export const STATUS={
 clear:{name:'Clear',long:'Named on the election page'},
 indirect:{name:'Hard to spot',long:'There, but a click away or not named for the task'},
 outdated:{name:'Out of date',long:'The label names a past election year'},
 broken:{name:'Dead link',long:'The only link to it does not work'},
 missing:{name:'Not found',long:'Not found on the page or the pages it links to'}
};
export const REASONS={
 blocked:'The county website turns away automated visits, so we could not read it. The page may work well for you.',
 'no-page':'We did not find an elections page on the county website.',
 'needs-browser':'The page is built in a way our reader cannot see. It may work well for you.',
 'entry-dead':'The elections page we had on file no longer opens.',
 unreachable:'The county website did not respond when we checked.',
 'no-site':'We did not find an official county website.',
 'site-down':'The county web address showed a hosting company’s placeholder page when we checked.',
 'site-compromised':'The county website contained hidden gambling links when we checked, a sign it may have been tampered with. We do not link to it.'
};
const hostOf=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}};
const web=u=>{try{return /^https?:$/.test(new URL(u).protocol)}catch{return false}};
export function validate(d){
 const fail=m=>{throw Error('Invalid index data: '+m)};
 if(d?.schema!=='firstvote-index/4')fail('schema');
 if(d.tasks?.length!==12||d.groups?.length!==4)fail('rubric');
 for(const g of d.groups)if(d.tasks.filter(t=>t.group===g.id).length!==3)fail('unbalanced group '+g.id);
 if(d.counties?.length!==159||new Set(d.counties.map(c=>c.id)).size!==159)fail('counties');
 for(const c of d.counties){
  if(c.status!=='scored'){if(!REASONS[c.reason])fail(c.id+' reason');continue}
  for(const t of d.tasks){const x=c.items[t.id];if(!x||!(x.status in POINTS))fail(c.id+' '+t.id);if(x.url&&!web(x.url))fail(c.id+' url')}
  if(score(d,c.items)!==c.score)fail(c.id+' score');
 }
 return d;
}
export const score=(d,items)=>Math.round(d.tasks.reduce((n,t)=>n+POINTS[items[t.id].status],0)/d.tasks.length*1000)/10;
export const groupScore=(d,c,g)=>d.tasks.filter(t=>t.group===g).reduce((n,t)=>n+POINTS[c.items[t.id].status],0);
export const scored=d=>d.counties.filter(c=>c.status==='scored');
export const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
export function rank(d,c){return 1+scored(d).filter(o=>o.score>c.score).length}
export function peers(d,c,n=5){return scored(d).filter(o=>o.id!==c.id).sort((a,b)=>Math.abs(Math.log(a.population/c.population))-Math.abs(Math.log(b.population/c.population))).slice(0,n).sort((a,b)=>b.score-a.score)}
export function tally(d){const s=scored(d);return d.tasks.map(t=>{const k={clear:0,indirect:0,outdated:0,broken:0,missing:0};for(const c of s)k[c.items[t.id].status]++;return {...t,...k,partial:k.indirect+k.outdated,none:k.broken+k.missing,total:s.length}})}
// Where to send a voter: the county's own page when it has a working one, and always the state's page beside it.
export function route(d,c,t){
 const x=c.items?.[t.id],state={label:t.id==='help'||t.id==='language'?'Georgia election guide':t.state.includes('mvp.')?'My Voter Page':'State page',url:t.state};
 // Retired state addresses only redirect to a general page, so send voters to the current one.
 if(!x||['missing','broken','outdated'].includes(x.status)||/^(?:sos\.georgia\.gov|elections\.sos\.ga\.gov)$/.test(hostOf(x.url)))return {main:state,own:false};
 if(x.via==='widget')return {main:{label:'County page, translate menu',url:x.url},alt:null,own:true};
 if(t.id==='help'&&c.phone&&x.via==='text')return {main:{label:c.phone,url:'tel:+1'+c.phone.replace(/\D/g,'')},alt:{label:'Office page',url:c.entry},own:true};
 const text=x.via==='text'||x.via==='heading',words=text&&x.label.replace(/…$/,'').split(' ').slice(0,6).join(' ');
 const url=text?x.url+'#:~:text='+encodeURIComponent(words).replace(/-/g,'%2D'):x.url;
 const h=hostOf(x.url),toState=/(?:^|\.)(?:sos\.ga|georgia)\.gov$/.test(h),other=!toState&&h!==hostOf(c.entry)&&h!==hostOf(c.home)&&h;
 return {main:{label:toState?state.label:other?`County’s link (${other})`:'County page',url},alt:toState?null:state,own:true};
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
export const HOW={
 register:'Add a link that says “Register to vote.”',
 eligibility:'Say who can register, or link to it: a U.S. citizen, a resident of the county, at least 17½.',
 status:'Add a link that says “Check your registration,” not only “My Voter Page.”',
 poll:'Add a link that says “Find your polling place,” not only “My Voter Page.”',
 early:'Add an “Early voting” heading with dates, hours and places, or a link to them.',
 mail:'Add a link that says “Vote by mail (absentee ballot).”',
 id:'List the photo ID voters can bring, or link to the state’s list.',
 ballot:'Add a link that says “See your sample ballot.”',
 dates:'Post the next election date and the registration deadline, and replace them after each election.',
 help:'Put the office phone, email, street address and hours on the page itself.',
 guide:'Add a short FAQ or link to a voter guide.',
 language:'Add a link in the language itself, such as “Español,” to translated voting information.'
};
export function gaps(d,c){return d.tasks.filter(t=>c.items[t.id].status!=='clear').map(t=>({task:t,item:c.items[t.id],worth:Math.round((1-POINTS[c.items[t.id].status])/12*1000)/10,how:HOW[t.id]})).sort((a,b)=>b.worth-a.worth)}
// Links an office can paste in today. Language help and office contact need the office's own content.
export function fix(d,c){
 const list=gaps(d,c).filter(g=>g.task.id!=='language'&&(g.task.id!=='help'||c.phone));
 const li=list.map(({task:t,item:x})=>{
  if(t.id==='help')return `    <li>Call the election office: <a href="tel:+1${c.phone.replace(/\D/g,'')}">${c.phone}</a></li>`;
  const own=x.status==='indirect'&&x.via==='sub'&&x.url&&x.link!=='dead';
  return `    <li><a href="${esc(own?x.url:t.state)}">${esc(t.anchor)}</a></li>`;
 });
 const items=structuredClone(c.items);for(const g of list)items[g.task.id]={status:'clear'};
 return {html:li.length?`<section aria-labelledby="voter-links">\n  <h2 id="voter-links">Voting in ${esc(c.name)} County</h2>\n  <ul>\n${li.join('\n')}\n  </ul>\n</section>`:'',count:li.length,after:score(d,items)};
}
export function letter(d,c,link){
 const g=gaps(d,c).slice(0,6);
 return `Hello,\n\nI looked at the ${c.name} County elections page as a first-time voter would: ${c.entry}\n\nA few things were hard to find or missing:\n${g.map(x=>`- ${x.task.label}: ${STATUS[x.item.status].long.toLowerCase()}. ${x.how}`).join('\n')}\n\nThe full list, with links you can paste into the page, is here: ${link}\n\nThank you for the work you do.\n`;
}
const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export function csv(d){
 const head=['county','fips','population','status','score','task','finding','points','evidence','evidence_url','election_page','checked'];
 const rows=d.counties.flatMap(c=>c.status==='scored'?d.tasks.map(t=>{const x=c.items[t.id];return [c.name,c.fips,c.population,'scored',c.score,t.label,STATUS[x.status].name,POINTS[x.status],x.label||'',x.url||'',c.entry,d.date]}):[[c.name,c.fips,c.population,'not scored','','','','',REASONS[c.reason],'',c.entry||'',d.date]]);
 return [head,...rows].map(r=>r.map(cell).join(',')).join('\r\n')+'\r\n';
}
