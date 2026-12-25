// The page editor behind "Fix the wording here": what to mark, how text becomes HTML again, and the changes software can make alone.
// Works on a copy of the page. Runs in the browser and in Node.
import {read,clean,words,sentences,stale,generic,PLAIN,PLAIN_RE,PHONE,GENERIC} from './checks.mjs';
const attr=(e,n)=>e.getAttribute(n);
const SAFE_LINK=/^(?:https?:|mailto:|tel:|[^:]*$|[/?#.])/i;
const FIELD='input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea';

/* A block's text as people edit it: links are [words](address), bold is **words**. Null when it holds something else. */
export function toText(e){
 let ok=true;
 const walk=(n,link=false)=>[...n.childNodes].map(c=>{
  if(c.nodeType===3)return c.nodeValue.replace(/[\u200b\u00ad\ufeff]/g,'').replace(/\s+/g,' ');if(c.nodeType!==1)return '';
  const t=c.tagName.toUpperCase();if(t==='BR')return '\n';if(/^(?:SCRIPT|STYLE)$/.test(t))return '';
  if(!/^(?:A|ABBR|B|BDI|CITE|CODE|EM|FONT|I|KBD|LABEL|MARK|SMALL|SPAN|STRONG|SUB|SUP|TIME|U)$/.test(t)){ok=false;return ''}
  const s=walk(c,link||t==='A');if(!s.trim())return s;const [,a,m,z]=s.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if(t==='A'&&attr(c,'href')!=null){if(/[[\]]/.test(m)||!SAFE_LINK.test(attr(c,'href').trim()))ok=false;return `${a}[${m}](${attr(c,'href').trim().replaceAll(' ','%20').replaceAll('(','%28').replaceAll(')','%29')})${z}`}
  return !link&&/^(?:B|STRONG)$/.test(t)&&!/\*|\]\(/.test(m)?`${a}**${m}**${z}`:s;
 }).join('');
 const s=walk(e).replace(/[ \t]+/g,' ').replace(/ ?\n ?/g,'\n').trim();
 return ok?s:null;
}
const TOKEN=/\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\n/g;
/* Plain runs of a marked-up string: [{text,href,bold,br}] */
export function runs(s){
 const out=[];let at=0;
 for(const m of s.matchAll(TOKEN)){if(m.index>at)out.push({text:s.slice(at,m.index)});out.push(m[0]==='\n'?{text:' ',br:true}:m[3]!=null?{text:m[3],bold:true}:SAFE_LINK.test(m[2])?{text:m[1],href:m[2]}:{text:m[1]});at=m.index+m[0].length}
 if(at<s.length)out.push({text:s.slice(at)});return out;
}
export const plain=s=>clean(runs(s).map(r=>r.text).join(''));
export function setText(e,s){
 const doc=e.ownerDocument,old=[...e.querySelectorAll('a[href]')];
 e.removeAttribute('data-q');const nodes=runs(s.trim()).map(r=>{
  if(r.br)return doc.createElement('br');if(r.bold){const b=doc.createElement('strong');b.textContent=r.text;return b}
  if(r.href){const i=old.findIndex(a=>attr(a,'href').trim().replaceAll(' ','%20').replaceAll('(','%28').replaceAll(')','%29')===r.href),a=i<0?doc.createElement('a'):old.splice(i,1)[0].cloneNode(false);if(i<0)a.setAttribute('href',r.href);a.textContent=r.text;return a}
  return doc.createTextNode(r.text)});
 while(e.firstChild)e.removeChild(e.firstChild);for(const n of nodes)e.appendChild(n);
}

/* Where a block goes wrong: ranges over its runs, plus one line for each kind of problem. */
export function marks(s,{today,heading=false,acronyms=[]}={}){
 const rs=runs(s),text=rs.map(r=>r.text).join(''),out=[],notes=[],add=(s,e,kind)=>out.push({s,e,kind});
 let at=0,long=0;const past=[];
 if(!heading){for(const x of sentences(text)){
  // sentences() tidies spaces, so find each one by its own words.
  const re=new RegExp(x.split(' ').map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('\\s+')),m=text.slice(at).match(re);if(!m)continue;const b=at+m.index,e=b+m[0].length;at=e;
  const n=words(x).length;if(n>25){add(b,e,'long');long=Math.max(long,n)}
  const d=stale(x,today);if(d){add(b,e,'past');past.push(d)}}
  if(words(text).length>100)notes.push(`${words(text).length} words in one paragraph. Split it`);
 }
 if(long){const k=out.filter(m=>m.kind==='long').length;notes.push(k===1?`${long}-word sentence`:`${k} long sentences, the longest ${long} words`)}
 notes.push(...past);
 let official=0;for(const m of text.matchAll(PLAIN_RE)){add(m.index,m.index+m[0].length,'word');official++}
 if(official)notes.push(official===1?'1 official word':official+' official words');
 for(const a of acronyms)for(const m of text.matchAll(new RegExp('\\b'+a+'\\b','g')))add(m.index,m.index+a.length,'word');
 const abbr=acronyms.filter(a=>new RegExp('\\b'+a+'\\b').test(text));if(abbr.length)notes.push(`Spell out ${abbr.join(' and ')}`);
 let i=0;const linked=[];
 for(const r of rs){if(r.href){linked.push([i,i+r.text.length]);if(GENERIC.test(r.text.trim())){add(i,i+r.text.length,'link');notes.push(`“${r.text.trim()}” does not say where it goes`)}}i+=r.text.length}
 for(const m of text.matchAll(PHONE))if(!linked.some(([b,e])=>m.index>=b&&m.index<e)){add(m.index,m.index+m[0].length,'link');notes.push(`${m[0]} cannot be tapped`)}
 const y=text.match(/\b20[0-3]\d\b/g);if(!past.length&&y&&(heading||linked.length)&&Math.max(...y)<+today.slice(0,4)&&(heading||linked.some(([b,e])=>/\b20[0-3]\d\b/.test(text.slice(b,e)))))notes.push(`Names ${Math.max(...y)}. Is it still current?`);
 return {ranges:out,notes};
}
/* The words in a text that have a plainer choice, each once. */
export const swaps=s=>[...new Set([...s.matchAll(PLAIN_RE)].map(m=>m[0].toLowerCase()))].map(w=>({from:w,to:PLAIN[w]}));
const like=(from,to)=>/^[A-Z]/.test(from)&&to?to[0].toUpperCase()+to.slice(1):to;
export const swap=(s,from,to)=>s.replace(new RegExp('\\b'+from+'\\b'+(to?'':'\\s?'),'gi'),m=>like(m,to));

/* The page as a list of things to edit, in reading order. */
/* A prompt in a new page counts as unwritten until someone replaces it. */
export const prompt=e=>attr(e,'data-q');
export function pieces(doc,url,{today,acronyms=[]}={}){
 const p=read(doc,url),want=new Map();
 for(const b of p.blocks){const text=toText(b.el);want.set(b.el,{type:'text',el:b.el,level:/^H[1-6]$/i.test(b.el.tagName)?+b.el.tagName[1]:0,list:b.list,cell:b.cell,text:text??b.text,fixed:text===null||!text.trim(),...marks(text??b.text,{today,heading:b.heading,acronyms})})}
 for(const i of p.root.querySelectorAll('img'))if(p.content(i)&&attr(i,'role')!=='presentation'&&attr(i,'width')!=='1')want.set(i,{type:'image',el:i,text:attr(i,'alt'),src:attr(i,'src')||'',ranges:[],notes:attr(i,'alt')===null&&!attr(i,'aria-label')?['This image has no description']:[]});
 for(const f of p.root.querySelectorAll(FIELD))if(p.content(f)&&!named(f,doc))want.set(f,{type:'field',el:f,text:'',hint:attr(f,'placeholder')||attr(f,'name')||'',ranges:[],notes:['This field has no label']});
 return [...p.root.querySelectorAll('*')].filter(e=>want.has(e)).map(e=>want.get(e));
}
function named(f,doc){
 if(clean(attr(f,'aria-label'))||attr(f,'aria-labelledby')||clean(attr(f,'title')))return true;const id=attr(f,'id');
 if(id&&[...doc.querySelectorAll('label')].some(l=>attr(l,'for')===id&&clean(l.textContent)))return true;
 for(let p=f.parentElement;p;p=p.parentElement)if(/^LABEL$/i.test(p.tagName))return !!clean(p.textContent);return false;
}
export function setPiece(x,value,level){
 const e=x.el,doc=e.ownerDocument;
 if(x.type==='image'){e.setAttribute('alt',value.trim());return}
 if(x.type==='field'){let id=attr(e,'id');if(!id){let n=1;while(doc.getElementById('field-'+n))n++;id='field-'+n;e.setAttribute('id',id)}const l=doc.createElement('label');l.setAttribute('for',id);l.textContent=value.trim();e.parentNode.insertBefore(l,e);return}
 let t=e;if(level&&level!==x.level){t=doc.createElement('h'+level);for(const a of [...e.attributes])t.setAttribute(a.name,a.value);while(e.firstChild)t.appendChild(e.firstChild);e.parentNode.replaceChild(t,e)}
 if(value!==x.text)setText(t,value);
}

/* Swaps that keep the sentence grammatical. The rest are offered one at a time in the editor. */
const SWAP=['in accordance with','pursuant to','in order to','prior to','subsequent to','in the event that','with respect to','in regard to','with regard to','at the present time','at this time','due to the fact that','in lieu of','commence','commencing','utilize','facilitate','expeditiously','heretofore','thereafter','forthwith','shall','obtain','remittance','per annum'];
/* Changes software can make without knowing the service. Edits doc and returns what it did. */
export function easyFixes(doc,url){
 const p=read(doc,url),done=[],html=doc.documentElement,head=doc.querySelector('head');
 if(!clean(attr(html,'lang'))){const w=words(p.plain.toLowerCase()),n=w.filter(x=>/^(?:the|and|of|to|for|is|or|in|a)$/.test(x)).length;if(w.length>30&&n/w.length>.12){html.setAttribute('lang','en');done.push({what:'Page language',before:'Not set',after:'English (lang="en")'})}}
 const v=doc.querySelector('meta[name="viewport" i]'),was=v&&attr(v,'content')||'';
 if(head&&(!v||/user-scalable\s*=\s*(?:no|0)|maximum-scale\s*=\s*(?:1(?:\.\d)?|0\.\d+)\b/i.test(was))){const m=v||doc.createElement('meta');m.setAttribute('name','viewport');m.setAttribute('content','width=device-width, initial-scale=1');if(!v)head.appendChild(m);done.push({what:'Phone setup',before:was||'Not set',after:'width=device-width, initial-scale=1'})}
 const topic=p.blocks.find(b=>b.heading)?.text;
 if(head&&generic(p.title)&&topic&&!generic(topic)){let t=doc.querySelector('title');if(!t){t=doc.createElement('title');head.appendChild(t)}t.textContent=topic;done.push({what:'Browser title',before:p.title||'Empty',after:topic})}
 for(const b of p.blocks){
  const s=toText(b.el);if(s===null)continue;let t=runs(s).map(r=>{
   let x=r.text;if(!r.href)for(const w of SWAP)if(!(b.heading&&w==='shall'))x=swap(x,w,PLAIN[w]);
   if(!r.href&&!r.bold)x=x.replace(PHONE,m=>{const d=m.replace(/\D/g,'').slice(-10);return d.length===10&&!/[A-Z]/.test(m)?`[${m}](tel:+1${d})`:m});
   return r.br?'\n':r.href?`[${x}](${r.href})`:r.bold?`**${x}**`:x}).join('');
  if(t!==s){setText(b.el,t);done.push({what:'Wording',before:plain(s),after:plain(t),link:plain(s)===plain(t)})}
 }
 for(const d of done)if(d.link){d.what='Phone number';d.after+=' (number can now be tapped)';delete d.link}else delete d.link;
 return done;
}
export const changeList=(changes,url)=>`Changes to ${url}\n\n${changes.map((c,i)=>`${i+1}. ${c.what}\nBefore: ${c.before}\nAfter: ${c.after}`).join('\n\n')}\n`;
// data-q marks the prompts in a new page. It never leaves the editor.
const clear=n=>{const c=n.cloneNode(true);for(const e of c.querySelectorAll('[data-q]'))e.removeAttribute('data-q');return c};
export const source=doc=>'<!doctype html>\n'+clear(doc.documentElement).outerHTML;
/* Only the content, for pasting into a website editor. */
export const content=(doc,url)=>clear(read(doc,url).root).innerHTML.trim();
