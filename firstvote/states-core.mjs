// Pure helpers behind the national page.
export const TASKS=[
 {id:'register',label:'Register to vote'},
 {id:'status',label:'Check your registration'},
 {id:'poll',label:'Find where to vote'},
 {id:'mail',label:'Vote early or by mail'},
 {id:'id',label:'Know which ID to bring'},
 {id:'office',label:'Contact the election office'}
];
// North Dakota is the only state with no voter registration.
const LABELS={'north-dakota':{register:'See who can vote (no registration needed)'}};
export const rows=s=>TASKS.filter(t=>s.links[t.id]).map(t=>({id:t.id,label:LABELS[s.id]?.[t.id]||t.label,url:s.links[t.id]}));
// vote.gov is the federal government's voter registration site. Its Spanish page for the Virgin Islands has a short address.
export const spanish=s=>'https://vote.gov/es/registrar/'+(s.code==='VI'?'vi/':s.id);
/* Says how each link was confirmed, and names the ones nobody has confirmed. */
export function confirmed(s,data,nice){
 const all=rows(s),n=s.opened.length,f=s.found.length,rest=all.filter(r=>!s.opened.includes(r.id)&&!s.found.includes(r.id)),links=k=>k===1?'link':'links';
 if(n===all.length)return `All ${n} links opened when we tested them on ${nice(data.date)}.`;
 const out=[];
 if(n)out.push(`${n} of ${all.length} links opened when we tested them on ${nice(data.date)}.`);
 if(f)out.push(`${n?`${f} more ${f===1?'is on a site':'are on sites'} that ${f===1?'blocks':'block'} automated tests. We found ${f===1?'it':'them'}`:`${s.name}’s sites block automated tests. We found ${f===all.length?`all ${f}`:`${f} of ${all.length}`} links`} in web search results on ${nice(data.foundDate)}.`);
 if(rest.length)out.push(`Not confirmed, so open ${rest.length===1?'it':'them'} before you share: ${rest.map(r=>r.label[0].toLowerCase()+r.label.slice(1)).join('; ')}.`);
 return out.join(' ');
}
export const hostOf=u=>new URL(u).hostname.replace(/^www\./,'');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
export const html=s=>`<h2>Voting in ${esc(s.name)}</h2>\n<ul>\n${rows(s).map(r=>`  <li><a href="${esc(r.url)}">${esc(r.label)}</a></li>`).join('\n')}\n</ul>`;
export const text=(s,page)=>`Voting in ${s.name}\n\n${rows(s).map(r=>`${r.label}: ${r.url}`).join('\n')}\n\nAll links: ${page}`;
export function find(data,q){const p=String(q??'').toLowerCase().trim().replace(/[^a-z]+/g,'-');return p?data.states.find(s=>s.id===p||s.code.toLowerCase()===p)||null:null}
export function validate(d){
 if(![d.date,d.foundDate].every(x=>/^20\d\d-\d\d-\d\d$/.test(x))||d.states?.length!==56)throw Error('states: expected a date and 56 places');
 for(const s of d.states){
  if(!/^[a-z-]+$/.test(s.id)||!/^[A-Z]{2}$/.test(s.code)||!s.links.office)throw Error('states: '+s.name);
  for(const [t,u] of Object.entries(s.links))if(!TASKS.some(x=>x.id===t)||new URL(u).protocol!=='https:')throw Error(`states: ${s.name} ${t}`);
  if(!Array.isArray(s.found)||[...s.opened,...s.found].some(t=>!s.links[t])||s.found.some(t=>s.opened.includes(t)))throw Error('states: opened '+s.name);
 }
 return d;
}
