import {scanEvidence,report,fingerprint} from './scan-core.mjs';
const $=id=>document.getElementById(id), mode=document.body.dataset.mode;
let current=null,busy=false;
const text=(tag,value,cls='')=>{const e=document.createElement(tag);e.textContent=String(value);if(cls)e.className=cls;return e};
function msg(value,error=false){$('status').textContent=value;$('status').classList.toggle('error',error)}
function link(label,url){const a=text('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function list(container,values,empty){container.replaceChildren();if(!values.length){container.append(text('p',empty,'empty'));return}const ul=text('ul','','side-list');for(const v of values)ul.append(text('li',v));container.append(ul)}
function render(result){
 current=result;$('results').hidden=false;$('examples').hidden=true;
 $('title').textContent=result.title;
 $('metadata').textContent=result.sourceKind+' · '+result.wordCount.toLocaleString()+' words · captured '+new Date(result.capturedAt).toLocaleString();
 $('sourceLink').replaceChildren();if(result.url)$('sourceLink').append(link('Open original source',result.url));
 for(const [id,key] of [['countText','text'],['countLink','links'],['countMissing','missing']])$(id).textContent=result.coverage[key];
 $('meterText').style.width=(result.coverage.text/result.coverage.total*100)+'%';$('meterLink').style.width=(result.coverage.links/result.coverage.total*100)+'%';
 const questions=$('questions');questions.replaceChildren();
 for(const q of result.questions){
  const s=text('section','','question'),h=text('div','','qhead');h.append(text('h3',q.label),text('span',q.status,'tag '+(q.status==='Text match'?'found':q.status==='Not found'?'missing':'')));s.append(h);
  if(q.evidence.length){s.append(text('blockquote',q.evidence[0]));if(q.evidence.length>1){const d=text('details','');d.append(text('summary','More matched passages'));for(const e of q.evidence.slice(1))d.append(text('blockquote',e));s.append(d)}}
  if(q.links.length){const ul=text('ul','','linklist');for(const x of q.links){const li=text('li','');li.append(link(x.label,x.url));ul.append(li)}s.append(ul)}
  if(!q.evidence.length&&!q.links.length)s.append(text('p','No match in this snapshot. Check other pages before treating it as missing.','no-evidence'));
  questions.append(s)
 }
 list($('dates'),result.dateMentions,'No date strings detected.');list($('contacts'),result.contacts,'No email or phone strings detected.');list($('issues'),result.issues.map(x=>x.text),'No selected structural flags were detected. This is not a full accessibility test.');
 const links=$('allLinks');links.replaceChildren();if(result.links.length){const ul=text('ul','','linklist');for(const x of result.links){const li=text('li','');li.append(link(x.label,x.url));ul.append(li)}links.append(ul)}else links.append(text('p','No inspectable links in this source.','empty'));
 $('hash').textContent=result.sha256?'Snapshot SHA-256: '+result.sha256:'Snapshot fingerprint unavailable.';
 $('resultHeading').focus({preventScroll:true});
}
function getUrl(){const raw=$('url').value.trim();if(!raw)return '';let u;try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{throw Error('Enter a valid public URL.')}if(u.protocol!=='https:'||u.username||u.password)throw Error('Use a public HTTPS URL without sign-in credentials.');return u.href}
async function make(raw,url,kind,capturedAt){
 const result=scanEvidence(raw,{mode,url,capturedAt:capturedAt||new Date().toISOString()});result.sourceKind=kind||result.sourceKind;result.sha256=await fingerprint(raw);render(result);
 msg('Scan finished. Review the matched passages and open the original source to confirm details.');
}
function setBusy(value){busy=value;$('scan').disabled=value;$('scanPaste').disabled=value;$('example').disabled=value;$('scan').textContent=value?'Scanning…':'Scan page'}
async function fetchPage(url){
 const api='https://firstvote-index.vercel.app/api/scan?url='+encodeURIComponent(url);
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),18000);
 try{const response=await fetch(api,{signal:controller.signal,credentials:'omit'});const data=await response.json();if(!response.ok||!data.html)throw Error(data.error||'Source could not be fetched.');return data}finally{clearTimeout(timer)}
}
$('scanForm').addEventListener('submit',async e=>{
 e.preventDefault();if(busy)return;setBusy(true);
 try{
  const url=getUrl();if(!url)throw Error('Enter a public page URL or choose the example.');
  msg('Retrieving the source page…');const data=await fetchPage(url);
  await make(data.html,data.url,'Retrieved HTML',data.capturedAt);
 }catch(err){$('pasteArea').hidden=false;msg((err.name==='AbortError'?'The page took too long to respond.':err.message||'Unable to retrieve the page.')+' Paste visible page text or saved HTML below to continue.',true)}
 finally{setBusy(false)}
});
$('togglePaste').addEventListener('click',()=>{$('pasteArea').hidden=!$('pasteArea').hidden;if(!$('pasteArea').hidden)$('paste').focus()});
$('scanPaste').addEventListener('click',async()=>{if(busy)return;setBusy(true);try{await make($('paste').value,getUrl(),'User-supplied snapshot')}catch(e){msg(e.message,true)}finally{setBusy(false)}});
$('file').addEventListener('change',async e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>750000){msg('Choose a file under 750 KB.',true);return}try{$('pasteArea').hidden=false;$('paste').value=await f.text();msg('File loaded. Choose Scan pasted source.')}catch{msg('File could not be read.',true)}finally{e.target.value=''}});
const examples={
 civic:'<main><h1>Apply for a library card</h1><p>Residents of Example County may apply for a free library card. Bring photo identification and proof of address.</p><h2>How to apply</h2><p>Complete the application form online or visit a branch. You will receive a confirmation email.</p><h2>Hours and assistance</h2><p>Office hours are Monday through Friday. Call 555-010-0142 or email library@example.invalid for help.</p><p>Applications submitted by October 12, 2025 were eligible for the fictional pilot program.</p><a href="https://example.invalid/form">Application form</a><img src="x"><h4>Other information</h4></main>',
 election:'<main><h1>Example County election information (fictional)</h1><p>Residents can learn how to register to vote by visiting the registration page. Voter registration eligibility and qualifications are explained there.</p><h2>Voting options</h2><p>Early voting and absentee voting are available in this fictional example. The sample deadline was October 12, 2025; it is not a real deadline.</p><a href="https://example.invalid/register">Voter registration form</a><a href="https://example.invalid/locations">Find your polling place</a><a href="https://example.invalid/sample-ballot">Sample ballot</a><p>Contact the election office at elections@example.invalid for assistance.</p></main>'
};
$('example').addEventListener('click',async()=>{if(busy)return;setBusy(true);try{$('url').value='';$('paste').value=examples[mode];await make(examples[mode],'','Fictional example');msg('Fictional example loaded. It contains no real election or service instructions.')}catch(e){msg(e.message,true)}finally{setBusy(false)}});
function download(name,data,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
$('downloadMd').addEventListener('click',()=>current&&download('source-evidence.md',report(current),'text/markdown;charset=utf-8'));
$('downloadJson').addEventListener('click',()=>current&&download('source-evidence.json',JSON.stringify(current,null,2),'application/json'));
$('copy').addEventListener('click',async()=>{if(!current)return;try{await navigator.clipboard.writeText(report(current));msg('Report copied.')}catch{msg('Clipboard unavailable. Download the Markdown report instead.',true)}});
