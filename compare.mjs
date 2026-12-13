import {CRITERIA,validateAudit,totalScore} from './core.mjs';
export function comparableAudits(records){
 if(!Array.isArray(records)||records.length<2||records.length>12)throw Error('Choose between 2 and 12 audit files.');
 const a=records.map(validateAudit);
 const normalize=x=>String(x||'').trim().replace(/\s+/g,' ').toLowerCase();
 const task=normalize(a[0].task);
 if(!task||task.length<8||a.some(x=>normalize(x.task)!==task))throw Error('The audit files must record the same defined task. Older exports without a task need to be reopened and saved with one.');
 for(const x of a){
  if(!CRITERIA.every(c=>x.reviewed[c.id]))throw Error('All five criteria must be marked reviewed for every audit.');
  let u;try{u=new URL(x.url)}catch{throw Error('Each audit must include its public source URL.')}
  if(!/^https?:$/.test(u.protocol)||u.username||u.password)throw Error('Invalid public source URL.');
  if(x.notes.trim().length<20)throw Error('Each audit requires substantive findings.');
  if(typeof x.createdAt!=='string'||!Number.isFinite(Date.parse(x.createdAt)))throw Error('Each audit requires a valid export timestamp.');
 }
 const unique=new Set(a.map(x=>x.url));if(unique.size!==a.length)throw Error('Choose distinct page URLs.');
 return {task:a[0].task.trim(),audits:a.map(x=>({page:x.page,url:x.url,createdAt:x.createdAt,scores:x.scores,notes:x.notes,total:totalScore(x.scores)}))};
}
export function comparisonReport(result){
 return ['# COP-1 comparative assessment','','Task: '+result.task,'','Same stated task; scores are self-attested reviews, not a validated empirical rank. Confirm equivalent inspection procedures and dates.','',...result.audits.flatMap(a=>['## '+a.page,'Source: '+a.url,'Export date: '+a.createdAt,'Weighted score: '+a.total.toFixed(1)+'/100',...CRITERIA.map(c=>'- '+c.name+': '+a.scores[c.id]+'/10'),'','Findings: '+a.notes,''])].join('\n');
}
