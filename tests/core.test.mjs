import test from 'node:test';
import assert from 'node:assert/strict';
import {CRITERIA, SCHEMA, analyzeText, totalScore, band, validateAudit} from '../core.mjs';

const scores={legibility:8,understandability:7,navigability:8,currency:8,actionability:9};
const prose='To apply for a card, complete the application and contact the office. '+
  'Bring identification to your appointment. Review the instructions before sending the form. '+
  'The office can explain what to do next. '.repeat(18);

test('published weights remain stable and sum to one',()=>{
  assert.deepEqual(CRITERIA.map(c=>c.weight),[0.20,0.30,0.20,0.15,0.15]);
  assert.equal(CRITERIA.reduce((n,c)=>n+c.weight,0),1);
});
test('score is mathematically correct on a 0–100 scale',()=>{
  assert.equal(totalScore(scores),78.5);
  assert.equal(totalScore(Object.fromEntries(CRITERIA.map(c=>[c.id,0]))),0);
  assert.equal(totalScore(Object.fromEntries(CRITERIA.map(c=>[c.id,10]))),100);
});
test('invalid, missing and nonfinite scores are rejected',()=>{
  for(const value of [NaN,Infinity,-1,10.1,'9',undefined,null]){
    assert.throws(()=>totalScore({...scores,currency:value}),/Currency/);
  }
});
test('bands have correct boundary values',()=>{
  assert.equal(band(54.9),'Hard to use');
  assert.equal(band(55),'Usable but flawed');
  assert.equal(band(70),'Strong');
  assert.equal(band(85),'Excellent');
  assert.throws(()=>band(101));
});
test('currency is never inferred from a date',()=>{
  const estimate=analyzeText(prose+' The deadline is January 15, 2025.');
  assert.equal(estimate.scores.currency,null);
  assert.ok(estimate.metrics.dates.some(x=>x.includes('2025')));
});
test('plain text does not invent page structure',()=>{
  const estimate=analyzeText(prose);
  assert.equal(estimate.scores.navigability,null);
  assert.equal(estimate.metrics.headingCount,null);
  assert.equal(estimate.metrics.linkCount,null);
  assert.ok(estimate.evidence.navigability.some(x=>x.includes('Plain text')));
});
test('known HTML structure produces measured suggestion',()=>{
  const estimate=analyzeText(prose,{kind:'html',headings:4,links:5,listItems:6,buttons:1,forms:1});
  assert.equal(estimate.metrics.headingCount,4);
  assert.equal(estimate.metrics.linkCount,5);
  assert.ok(estimate.scores.navigability>=7);
  assert.equal(estimate.scores.currency,null);
});
test('short text can be inspected without invented reading ease',()=>{
  const result=analyzeText('This guide explains how to apply for a library card in the county.');
  assert.equal(result.metrics.readingEase,null);
  assert.equal(result.metrics.wordCount,13);
});
test('empty, wrong-type and oversized sources fail safely',()=>{
  assert.throws(()=>analyzeText(''),/Not enough/);
  assert.throws(()=>analyzeText(null),/string/);
  assert.throws(()=>analyzeText('A '.repeat(250001)),/limit/);
});
test('scoring never produces invalid estimates for large jargon loads',()=>{
  const result=analyzeText(('pursuant to the ordinance notwithstanding the affidavit ').repeat(50),{kind:'html',headings:0,links:0,forms:0});
  for(const [key,value] of Object.entries(result.scores)) {
    if(value!==null)assert.ok(value>=0&&value<=10,key);
  }
});
test('portable audit validates scores and review flags',()=>{
  const audit={schema:SCHEMA,page:'Library card',url:'https://example.org',notes:'Inspect on mobile.',
    scores,reviewed:Object.fromEntries(CRITERIA.map(c=>[c.id,false]))};
  assert.equal(validateAudit(audit),audit);
  assert.throws(()=>validateAudit({...audit,schema:'bad'}),/format/);
  assert.throws(()=>validateAudit({...audit,reviewed:{...audit.reviewed,currency:1}}),/review flag/);
  assert.throws(()=>validateAudit({...audit,scores:{...scores,currency:999}}),/score/);
});
