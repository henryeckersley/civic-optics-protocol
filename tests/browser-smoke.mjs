import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
const context=await browser.newContext({acceptDownloads:true});
const page=await context.newPage();
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
try{
  await page.goto(new URL('workbench.html',process.env.BASE_URL||'http://127.0.0.1:8765/').href,{waitUntil:'networkidle'});
  assert.match(await page.title(),/Civic Optics/);
  assert.equal(await page.locator('#copy').isDisabled(),true);

  await page.getByRole('button',{name:'Try a sample'}).click();
  await page.getByText(/Evidence extracted from/).waitFor();
  assert.equal(await page.locator('.criterion').count(),5);
  assert.match(await page.locator('#band').innerText(),/Draft estimate/);
  assert.match(await page.locator('#coverage').innerText(),/0 of 5/);
  assert.equal(await page.locator('#copy').isEnabled(),true);
  assert.notEqual(await page.locator('#total').innerText(),'— /100');
  assert.match(await page.locator('#rubric').innerText(),/Currency/);
  assert.match(await page.locator('#rubric').innerText(),/No automatic score available/);

  // Range controls remain mounted and keyboard-focusable while their values change.
  const first=page.locator('#score-legibility');
  await first.focus();
  const before=Number(await first.inputValue());
  await page.keyboard.press('ArrowRight');
  assert.equal(Number(await first.inputValue()),Math.min(before+1,10));
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'score-legibility');

  for(let i=0;i<5;i++)await page.locator('.criterion .review input').nth(i).check();
  assert.match(await page.locator('#band').innerText(),/Reviewed/);
  assert.match(await page.locator('#coverage').innerText(),/5 of 5/);

  const saveEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:'Download .json'}).click();
  const saved=await saveEvent;
  const contents=JSON.parse(await readFile(await saved.path(),'utf8'));
  assert.equal(contents.schema,'cop-audit/2');
  assert.equal(contents.reviewed.currency,true);
  assert.equal(Object.keys(contents.scores).length,5);
  assert.equal('source' in contents,false);

  assert.equal(await page.locator('#sourcePreview').isVisible(),true);
  assert.match(await page.locator('#sourcePreview').innerText(),/Apply for a Library Card/);
  await page.getByRole('button',{name:'Edit original source'}).click();
  await page.locator('#source').fill('Changed source text. ' .repeat(20));
  assert.equal(await page.locator('#copy').isDisabled(),true);
  assert.match(await page.locator('#coverage').innerText(),/SOURCE CHANGED/);
  await page.getByRole('button',{name:'Analyze source'}).click();
  await page.getByText(/Evidence extracted from/).waitFor();
  assert.match(await page.locator('#coverage').innerText(),/0 of 5/);

  await page.getByRole('button',{name:'Clear workspace'}).click();
  assert.equal(await page.locator('#copy').isDisabled(),true);
  await page.locator('#auditFile').setInputFiles({name:'audit.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(contents))});
  await page.getByText(/Saved audit opened/).waitFor();
  assert.match(await page.locator('#coverage').innerText(),/5 of 5/);

  await page.getByRole('button',{name:'Clear workspace'}).click();
  await page.locator('#sourceFile').setInputFiles({name:'test.html',mimeType:'text/html',buffer:Buffer.from('<html><body><h1>Service</h1><p>'+('How to apply for an application and submit a form. ').repeat(20)+'</p></body></html>')});
  await page.getByText(/Loaded test.html/).waitFor();
  await page.getByRole('button',{name:'Analyze source'}).click();
  await page.getByText(/Evidence extracted from/).waitFor();
  assert.equal(await page.locator('.metric').count(),8);

  assert.deepEqual(errors,[],'Unexpected browser script exceptions');
  process.stdout.write('PASS: browser analyze / review / export / import / reset / file upload / slider / error checks\n');
}finally{
  await browser.close();
}
