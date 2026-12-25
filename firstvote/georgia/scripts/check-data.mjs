#!/usr/bin/env node
// Guards a data refresh. Usage: node scripts/check-data.mjs NEW.json [PREVIOUS.json]
// Fails when the new file is malformed, or moves so much that the reader probably broke.
import {readFile} from 'node:fs/promises';
import {validate,scored} from '../index-core.mjs';
const [now,old]=await Promise.all(process.argv.slice(2,4).map(async f=>validate(JSON.parse(await readFile(f)))));
const mean=d=>scored(d).reduce((n,c)=>n+c.score,0)/scored(d).length,problems=[];
console.log(`${now.date}: ${scored(now).length} scored, mean ${mean(now).toFixed(1)}`);
if(old){
 const was=new Map(old.counties.map(c=>[c.id,c])),moved=now.counties.filter(c=>c.status!==was.get(c.id).status||c.score!==was.get(c.id).score);
 for(const c of moved)console.log(`${c.name}: ${was.get(c.id).score??was.get(c.id).reason} to ${c.score??c.reason}`);
 if(scored(now).length<scored(old).length*.93)problems.push(`Only ${scored(now).length} counties scored, down from ${scored(old).length}.`);
 if(Math.abs(mean(now)-mean(old))>6)problems.push(`The mean moved from ${mean(old).toFixed(1)} to ${mean(now).toFixed(1)}.`);
 const big=moved.filter(c=>c.score!=null&&was.get(c.id).score!=null&&Math.abs(c.score-was.get(c.id).score)>=40);
 if(big.length>8)problems.push(`${big.length} counties moved 40 points or more.`);
}
if(problems.length){console.error(problems.join('\n'));process.exit(1)}
