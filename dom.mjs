// Small page helpers shared by the tools.
export const $=s=>document.querySelector(s);
export const el=(tag,attrs={},...kids)=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(v==null||v===false)continue;if(k==='text')n.textContent=v;else if(k==='class')n.className=v;else if(k.startsWith('on'))n.addEventListener(k.slice(2),v);else n.setAttribute(k,v===true?'':v)}n.append(...kids.flat().filter(k=>k!=null&&k!==false));return n};
const NS='http://www.w3.org/2000/svg';
export const svg=(tag,attrs={},...kids)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);n.append(...kids);return n};
const SHAPES={yes:'M6.5 12.5l3.700 3.700 7.300-8.200',part:'M7.500 12h9',no:'M8 8l8 8M16 8l-8 8'};
const SIGNS={yes:'M12 1a11 11 0 1 1 0 22a11 11 0 1 1 0-22Z',part:'M12 .5 23.500 12 12 23.500 .5 12Z',no:'M7.500 1.200h9L22.800 7.500v9L16.500 22.800h-9L1.200 16.500v-9Z'};
/* A status mark: a circle, a warning diamond or a stop sign. The shape carries the meaning, the label says it, the color only helps. */
export const icon=(kind,label)=>{const n=svg('svg',{viewBox:'0 0 24 24',class:'mk '+kind,...(label?{role:'img','aria-label':label}:{'aria-hidden':'true'})},svg('path',{class:'s',d:SIGNS[kind]}),svg('path',{d:SHAPES[kind]}));return n};
export const nice=d=>new Date(d+'T12:00:00Z').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric',timeZone:'UTC'});
export const many=(n,one,more=one+'s')=>`${n} ${n===1?one:more}`;
export async function copy(b,t){const was=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copied'}catch{b.textContent='Your browser blocked copying'}setTimeout(()=>b.textContent=was,2200)}
export function save(name,text,type){const a=el('a',{href:URL.createObjectURL(new Blob([text],{type})),download:name});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
