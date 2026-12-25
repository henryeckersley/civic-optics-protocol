// Writes the check tables in protocol.md from checks.mjs, so the document cannot drift from the code.
import {readFile,writeFile} from 'node:fs/promises';
import {CHECKS,CRITERIA,QUESTIONS,BY_HAND} from '../checks.mjs';
export const tables=()=>CRITERIA.map(c=>`### ${c.name}, ${c.weight}%\n\n${c.ask}\n\n| Check | Weight | WCAG 2.1 |\n|---|---:|---|\n${[...CHECKS.filter(k=>k.criterion===c.id).map(k=>`| ${k.ok} | ${k.weight} | ${k.wcag?k.wcag.sc+' '+k.wcag.name:''} |`),...QUESTIONS.filter(q=>q.criterion===c.id).map(q=>`| Answers “${q.q}” | 2 | |`),...BY_HAND.filter(h=>h.criterion===c.id).map(h=>`| By hand: ${h.q} | ${h.weight} | |`)].join('\n')}`).join('\n\n');
const START='<!-- checks:start -->',END='<!-- checks:end -->';
export const fill=s=>s.slice(0,s.indexOf(START)+START.length)+'\n\n'+tables()+'\n\n'+s.slice(s.indexOf(END));
if(process.argv[2]==='--write'){const f=new URL('../protocol.md',import.meta.url);await writeFile(f,fill(await readFile(f,'utf8')))}
