import {CRITERIA, SCHEMA, analyzeText, totalScore, band, validateAudit} from './core.mjs';

const byId = id => document.getElementById(id);
const state = {analysis:null, scores:Object.fromEntries(CRITERIA.map(c=>[c.id,5])),
  reviewed:Object.fromEntries(CRITERIA.map(c=>[c.id,false])), sourceKind:'', imported:false, dirty:false};
function status(message, error=false) {byId('status').textContent=message;byId('status').classList.toggle('error',error)}
function number(value) {return value === null || value === undefined ? 'Not observable' : String(value)}
function resetScores() {
  state.scores=Object.fromEntries(CRITERIA.map(c=>[c.id,5]));
  state.reviewed=Object.fromEntries(CRITERIA.map(c=>[c.id,false]));
}
function renderRubric() {
  const host=byId('rubric');host.replaceChildren();
  for (const item of CRITERIA) {
    const section=document.createElement('section');section.className='criterion';
    const heading=document.createElement('div');heading.className='criterion-head';
    const title=document.createElement('h3');title.textContent=item.name;
    const weight=document.createElement('span');weight.className='weight';weight.textContent=(item.weight*100)+'% WEIGHT';
    heading.append(title,weight);section.append(heading);
    const guide=document.createElement('p');guide.className='criterion-guide';guide.textContent=({legibility:'Can a reader comfortably see and scan the page?',understandability:'Can a first-time visitor understand the instructions?',navigability:'Can a visitor find the right information and reach the right service?',currency:'Do the instructions match current official rules and deadlines?',actionability:'Can a visitor complete the task or identify the next step?'})[item.id];section.append(guide);
    const controls=document.createElement('div');controls.className='controls';
    const slider=document.createElement('input');slider.type='range';slider.min='0';slider.max='10';slider.step='1';
    slider.id='score-'+item.id;slider.setAttribute('aria-label',item.name+' score');slider.value=state.scores[item.id];
    slider.disabled=!state.analysis;
    slider.addEventListener('input',()=>{state.scores[item.id]=Number(slider.value);state.reviewed[item.id]=false;val.textContent=slider.value;box.checked=false;review.classList.remove('reviewed');text.textContent='Mark reviewed after independent inspection';renderResult()});
    const val=document.createElement('output');val.className='value';val.htmlFor=slider.id;val.textContent=slider.value;
    controls.append(slider,val);section.append(controls);
    const review=document.createElement('label');review.className='review'+(state.reviewed[item.id]?' reviewed':'');
    const box=document.createElement('input');box.type='checkbox';box.checked=state.reviewed[item.id];box.disabled=!state.analysis;
    box.addEventListener('change',()=>{state.reviewed[item.id]=box.checked;review.classList.toggle('reviewed',box.checked);text.textContent=box.checked?'Reviewed against live page and current guidance':'Mark reviewed after independent inspection';renderResult()});
    const text=document.createElement('span');
    text.textContent=state.reviewed[item.id]?'Reviewed against live page and current guidance':'Mark reviewed after independent inspection';
    review.append(box,text);section.append(review);
    const list=document.createElement('ul');list.className='evidence';
    const lines=state.analysis?.evidence?.[item.id] || [
      item.id==='currency'?'Check dates and procedures against current official guidance.':'Analyze a source to see supporting signals.'];
    for(const line of lines){const li=document.createElement('li');li.textContent=String(line);list.append(li)}
    if(state.analysis && !state.imported && state.analysis.scores[item.id]===null) {
      const li=document.createElement('li');li.textContent='No automatic score available; 5 is an unreviewed placeholder.';list.append(li);
    }
    const details=document.createElement('details');details.className='evidence-details';details.open=Boolean(state.analysis);const summary=document.createElement('summary');summary.textContent='Evidence and limits';details.append(summary,list);section.append(details);host.append(section);
  }
}
function renderResult() {
  const reviewed=CRITERIA.filter(c=>state.reviewed[c.id]).length;
  byId('coverage').textContent='Reviewed '+reviewed+' of 5 criteria'+(state.dirty?' · SOURCE CHANGED':'');
  const enabled=Boolean(state.analysis) && !state.dirty;
  for(const id of ['copy','markdown','json']) byId(id).disabled=!enabled;
  if(!state.analysis){byId('total').innerHTML='— <span>/100</span>';byId('band').textContent='Not started';byId('detail').textContent='No score is produced until there is source material to review.';return}
  const total=totalScore(state.scores);
  byId('total').replaceChildren(document.createTextNode(total.toFixed(1)+' '));
  const suffix=document.createElement('span');suffix.textContent='/100';byId('total').append(suffix);
  byId('band').textContent=reviewed===5&&!state.dirty?'Reviewed · '+band(total):'Draft estimate · '+band(total);
  byId('detail').textContent=state.dirty?
    'Source has changed. Analyze again before exporting an audit.' :
    reviewed===5?'All five assessments marked reviewed. Retain independent evidence in the findings field.':
    'A provisional number based on detectable signals and unreviewed placeholders. Do not publish as a verified page grade.';
}
function renderMetrics() {
  const host=byId('metrics');host.replaceChildren();
  if(!state.analysis){const p=document.createElement('p');p.className='fine';p.textContent='No content analyzed yet.';host.append(p);return}
  const m=state.analysis.metrics||{};
  const rows=[['Words',m.wordCount],['Reading ease',m.readingEase],
    ['Headings',m.headingCount],['Links',m.linkCount],['List items',m.listCount],
    ['Long paragraphs',m.longParagraphs],['Action words',m.actionWords],['Date strings',Array.isArray(m.dates)?m.dates.length:null]];
  for(const [name,value] of rows){
    const item=document.createElement('div');item.className='metric';
    const num=document.createElement('span');num.className='number';num.textContent=number(value);
    if(value===null||value===undefined)num.style.fontSize='15px';
    const label=document.createElement('span');label.className='name';label.textContent=name;
    item.append(num,label);host.append(item);
  }
}
function showSourceInput(){byId('source').hidden=false;byId('sourcePreview').hidden=true;byId('editSource').hidden=true;}
function showReadableSource(text){byId('sourcePreview').textContent=text;byId('sourcePreview').hidden=false;byId('source').hidden=true;byId('editSource').hidden=false;}
byId('editSource').addEventListener('click',()=>{showSourceInput();byId('source').focus();});
function markSourceChanged() {
  if(!state.analysis)return;
  state.dirty=true;renderResult();status('Source changed. Run Analyze source again before exporting.');
}
function parseInput(raw) {
  const html=/<(?:!doctype\s+html|html|body|main|article|section|h[1-6]|p|div|a|ul|ol|li|form|script|style)\b/i.test(raw);
  if(!html)return {text:raw, structure:null, title:'', kind:'pasted text'};
  const template=document.createElement('template');template.innerHTML=raw;const doc=template.content;
  const title=(doc.querySelector('title')?.textContent||doc.querySelector('h1')?.textContent||'').trim();
  doc.querySelectorAll('title,script,style,noscript,template,svg,canvas,iframe,link,meta,base').forEach(node=>node.remove());
  const structure={kind:'html',headings:doc.querySelectorAll('h1,h2,h3,h4,h5,h6').length,
    links:doc.querySelectorAll('a[href]').length,listItems:doc.querySelectorAll('li').length,
    buttons:doc.querySelectorAll('button,input[type=submit],input[type=button]').length,
    forms:doc.querySelectorAll('form').length};
  const blocks=new Set(['P','DIV','SECTION','ARTICLE','MAIN','LI','BR','H1','H2','H3','H4','H5','H6','TR','TD','TH','FORM','NAV','FOOTER','HEADER']);
  function collect(node){
    if(node.nodeType===3)return node.nodeValue||'';
    if(node.nodeType!==1&&node.nodeType!==11)return '';
    let str=blocks.has(node.tagName)?'\n':'';
    for(const child of node.childNodes)str+=collect(child);
    return str+(blocks.has(node.tagName)?'\n':'');
  }
  const text=collect(doc).replace(/[ \t]+/g,' ').replace(/\n[ \t]+/g,'\n').replace(/\n{3,}/g,'\n\n').trim();
  return {text,structure,title,kind:'HTML'};
}
async function acquireSource() {
  const raw=byId('source').value.trim();
  if(raw)return {raw,kind:'paste'};
  const address=byId('url').value.trim();
  if(!address)throw new Error('Paste a source, import a file or enter a public HTTPS URL.');
  let parsed;
  try{parsed=new URL(address)}catch{throw new Error('Enter a valid HTTPS URL.')}
  if(parsed.protocol!=='https:')throw new Error('Only HTTPS URLs can be fetched directly.');
  const controller=new AbortController();const timeout=setTimeout(()=>controller.abort(),10000);
  try{
    const response=await fetch(parsed.href,{method:'GET',mode:'cors',credentials:'omit',signal:controller.signal});
    if(!response.ok)throw new Error('HTTP '+response.status);
    const contentType=response.headers.get('content-type')||'';
    if(!/html|text\/plain|application\/xhtml/i.test(contentType))throw new Error('The URL did not return text or HTML.');
    const raw=await response.text();
    if(raw.length>500000)throw new Error('Source exceeds 500,000 characters.');
    return {raw,kind:'direct URL fetch'};
  }catch(error){
    throw new Error('Could not read this page directly ('+(error.name==='AbortError'?'request timed out':error.message)+'). Many government sites prohibit browser cross-origin requests. Copy the visible text or import saved HTML instead.');
  }finally{clearTimeout(timeout)}
}
async function analyze(){
  byId('analyze').disabled=true;status('Reading source and preparing review suggestions…');
  try{
    const source=await acquireSource(), parsed=parseInput(source.raw);
    const result=analyzeText(parsed.text,parsed.structure);
    if(!byId('page').value.trim())byId('page').value=parsed.title|| (byId('url').value.trim()||'Untitled page');
    state.analysis=result;state.imported=false;state.dirty=false;state.sourceKind=source.kind+'/'+parsed.kind;
    resetScores();
    for(const c of CRITERIA)if(result.scores[c.id]!==null)state.scores[c.id]=result.scores[c.id];
    renderRubric();renderMetrics();renderResult();
    if(source.kind==='direct URL fetch')byId('source').value=source.raw;
    showReadableSource(parsed.text);
    status('Evidence extracted from '+state.sourceKind+'. Scores are provisional until you review each criterion.');
  }catch(error){state.dirty=Boolean(state.analysis);renderResult();status(error.message||'Analysis failed.',true)}
  finally{byId('analyze').disabled=false}
}
function clear(){
  showSourceInput();byId('sourcePreview').textContent='';
  byId('page').value='';byId('url').value='';byId('source').value='';byId('sourceFile').value='';
  byId('notes').value='';byId('task').value='';state.analysis=null;state.imported=false;state.dirty=false;state.sourceKind='';
  resetScores();renderRubric();renderMetrics();renderResult();status('Workspace cleared. No audit data is retained by the application.');
}
function record(){
  const audit={schema:SCHEMA, createdAt:new Date().toISOString(),page:byId('page').value.trim(),
    url:byId('url').value.trim(),task:byId('task').value.trim(),notes:byId('notes').value,
    scores:{...state.scores},reviewed:{...state.reviewed},sourceKind:state.sourceKind,
    metrics:state.analysis?.metrics||null,evidence:state.analysis?.evidence||null};
  return validateAudit(audit);
}
function report(audit){
  const reviewed=CRITERIA.every(c=>audit.reviewed[c.id]);
  const lines=['# Civic Optics audit','',
    '**Page:** '+(audit.page||'Untitled'), '**URL:** '+(audit.url||'Not recorded'),
    '**Audit generated:** '+audit.createdAt,'**Source:** '+(audit.sourceKind||'Not recorded'),
    '**Status:** '+(reviewed?'All five criteria reviewed':'Draft; '+CRITERIA.filter(c=>audit.reviewed[c.id]).length+' of 5 criteria reviewed'),
    '**Index:** '+totalScore(audit.scores).toFixed(1)+'/100 ('+band(totalScore(audit.scores))+')',
    '', '## Criteria',''];
  for(const c of CRITERIA){
    lines.push('- '+c.name+': '+audit.scores[c.id]+'/10 ('+(audit.reviewed[c.id]?'reviewed':'not reviewed')+')');
  }
  lines.push('','## Observations','');
  for(const c of CRITERIA){
    lines.push('### '+c.name);
    for(const line of audit.evidence?.[c.id]||[])lines.push('- '+String(line));
    lines.push('');
  }
  lines.push('## Findings and independent verification','',audit.notes||'No analyst notes recorded.','',
    '---','This audit uses heuristic signals as prompts, not proof of legal currency, real-world accessibility or usability. Verify against the live page and official guidance.');
  return lines.join('\n');
}
function download(filename,body,type){
  const url=URL.createObjectURL(new Blob([body],{type}));
  const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function saveName(ext){return 'civic-optics-audit.'+ext}
byId('analyze').addEventListener('click',analyze);
byId('reset').addEventListener('click',clear);
byId('example').addEventListener('click',()=>{
  clear();byId('page').value='Sample library card application (fictional)';byId('task').value='Find instructions for applying for a library card';
  byId('source').value='<html><head><title>Apply for a Library Card</title></head><body><h1>Apply for a Library Card</h1><p>Residents may request a free library card. Bring a photo ID and proof of residence when visiting a branch. You can also complete the form online.</p><h2>Who can apply?</h2><p>Adults living in the county can apply. Children must have a parent or guardian sign the form. Cards may be used at any library in the county.</p><h2>How to apply</h2><ol><li>Complete the application.</li><li>Show proof of address.</li><li>Pick up the card at a branch.</li></ol><p>Questions? Call 404-555-0134. The application is due by December 20, 2024. Check whether these instructions are current.</p><a href="/library/cards">Application form</a></body></html>';
  analyze();
});
byId('source').addEventListener('input',markSourceChanged);
byId('url').addEventListener('input',markSourceChanged);
byId('sourceFile').addEventListener('change',async event=>{
  const f=event.target.files?.[0];if(!f)return;
  if(!/\.(txt|html|htm)$/i.test(f.name)){status('Choose a .txt, .htm or .html file.',true);return}
  if(f.size>500000){status('File too large (500,000 character limit).',true);return}
  showSourceInput();byId('source').value=await f.text();markSourceChanged();status('Loaded '+f.name+'. Click Analyze source.');
});
byId('copy').addEventListener('click',async()=>{
  const data=report(record());
  try{await navigator.clipboard.writeText(data);status('Report copied to clipboard.')}
  catch{const textarea=document.createElement('textarea');textarea.value=data;document.body.append(textarea);textarea.select();
    const ok=document.execCommand('copy');textarea.remove();status(ok?'Report copied to clipboard.':'Clipboard unavailable; use Download .md.',!ok)}
});
byId('markdown').addEventListener('click',()=>download(saveName('md'),report(record()),'text/markdown;charset=utf-8'));
byId('json').addEventListener('click',()=>download(saveName('json'),JSON.stringify(record(),null,2)+'\n','application/json'));
byId('auditFile').addEventListener('change',async event=>{
  const f=event.target.files?.[0];if(!f)return;
  if(f.size>2000000){status('Saved audit is too large.',true);return}
  try{
    const data=validateAudit(JSON.parse(await f.text()));
    byId('page').value=data.page;byId('url').value=data.url;byId('notes').value=data.notes;byId('task').value=typeof data.task==='string'?data.task:'';
    showSourceInput();byId('sourcePreview').textContent='';byId('source').value='';
    state.scores={...data.scores};state.reviewed={...data.reviewed};
    state.analysis={scores:{...data.scores},metrics:data.metrics||{},evidence:data.evidence||{}};
    state.sourceKind=data.sourceKind||'saved audit';state.imported=true;state.dirty=false;
    renderRubric();renderMetrics();renderResult();
    status('Saved audit opened. Original source text is not included in this file.');
  }catch(error){status('Could not open audit: '+error.message,true)}
  finally{event.target.value=''}
});
renderRubric();renderMetrics();renderResult();
