import {chromium} from 'playwright-core';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'/usr/bin/google-chrome',args:['--no-sandbox']});
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:8765/workbench.html');
 await page.getByRole('button',{name:'Try a sample'}).click();
 await page.getByText(/Evidence extracted from/).waitFor();
 await mkdir('screenshots',{recursive:true});
 await page.screenshot({path:'screenshots/civic-optics-desktop.png',fullPage:true});
 await page.screenshot({path:'screenshots/civic-optics-workbench.jpg',type:'jpeg',quality:70});
 for(const width of [390,320]){
  await page.setViewportSize({width,height:844});
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
  if(overflow)throw Error('Horizontal overflow at '+width+'px');
  if(width===390)await page.screenshot({path:'screenshots/civic-optics-mobile.png',fullPage:true});
 }
}finally{await browser.close()}
