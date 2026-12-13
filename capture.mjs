export const CAPTURE_SCHEMA='civic-source-capture/1';
export function readCapture(value){
 if(typeof value!=='string')throw Error('Expected text or capture JSON.');
 const trimmed=value.trim();if(!trimmed.startsWith('{'))return null;
 let record;try{record=JSON.parse(trimmed)}catch{return null}
 if(record.schema!==CAPTURE_SCHEMA)return null;
 if(typeof record.html!=='string'||record.html.length<30||record.html.length>750000)throw Error('The capture has invalid or oversized source content.');
 const u=new URL(record.url);if(!/^https?:$/.test(u.protocol)||u.username||u.password)throw Error('The capture does not contain a valid public page URL.');
 const d=new Date(record.capturedAt);if(!Number.isFinite(d.valueOf()))throw Error('The capture timestamp is invalid.');
 return {html:record.html,url:u.href,capturedAt:d.toISOString()};
}
// This function runs only when the visitor explicitly activates the bookmark on an open page.
// The copy contains no cookies, browser storage, passwords, form values or scripts.
export function collectOpenPage(doc=document,locationHref=location.href){
 const root=doc.querySelector('main,[role="main"],article')||doc.body;
 if(!root)throw Error('No readable page content.');
 const copy=doc.createElement('main');
 const title=doc.createElement('h1');title.textContent=doc.title||'Captured public page';copy.append(title);
 const banned=new Set(['SCRIPT','STYLE','TEMPLATE','NOSCRIPT','IFRAME','SVG','CANVAS','OBJECT','EMBED','INPUT','TEXTAREA','SELECT','FORM','VIDEO','AUDIO']);
 const allowed=new Set(['P','DIV','SECTION','ARTICLE','H1','H2','H3','H4','H5','H6','UL','OL','LI','DL','DT','DD','TABLE','THEAD','TBODY','TR','TD','TH','SUMMARY','DETAILS','BLOCKQUOTE','A','IMG','BR','SPAN','STRONG','EM','B','I','SMALL','LABEL','BUTTON']);
 let nodes=0;
 function walk(source,target){
  if(++nodes>18000)return;
  if(source.nodeType===3){target.append(doc.createTextNode(source.nodeValue||''));return}
  if(source.nodeType!==1||banned.has(source.tagName)||source.hidden||source.getAttribute('aria-hidden')==='true')return;
  const style=doc.defaultView.getComputedStyle(source);if(style.display==='none'||style.visibility==='hidden')return;
  const el=doc.createElement(allowed.has(source.tagName)?source.tagName.toLowerCase():'div');
  if(source.tagName==='A'){try{const u=new URL(source.getAttribute('href')||'',locationHref);if(/^https?:$/.test(u.protocol)&&!u.username&&!u.password)el.setAttribute('href',u.href)}catch{}}
  if(source.tagName==='IMG'&&source.hasAttribute('alt'))el.setAttribute('alt',source.getAttribute('alt'));
  if(source.hasAttribute('aria-label'))el.setAttribute('aria-label',source.getAttribute('aria-label'));
  for(const child of source.childNodes)walk(child,el);
  target.append(el);
 }
 for(const child of root.childNodes)walk(child,copy);
 const html=copy.outerHTML;if(html.length>750000)throw Error('The page is too large. Copy the relevant visible section instead.');
 return {schema:'civic-source-capture/1',url:locationHref,title:doc.title,capturedAt:new Date().toISOString(),html};
}
export function captureBookmarklet(){
 return 'javascript:(async()=>{try{const collect='+collectOpenPage.toString()+';const captured=collect(document,location.href);const data=JSON.stringify(captured);try{await navigator.clipboard.writeText(data);alert("Page captured. Return to the scanner and choose Scan clipboard.");}catch{const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([data],{type:"application/json"}));link.download="civic-source-capture.json";document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000);alert("Capture saved. Import the JSON file in the scanner.");}}catch(e){alert("Could not capture this page: "+e.message);}})()';
}
