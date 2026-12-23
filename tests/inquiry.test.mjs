import test from 'node:test';
import assert from 'node:assert/strict';
import {recommend,draft} from '../public/js/guide.js';
import catalog from '../src/data/services.json' with {type:'json'};
const examples = {
  'business-transformation':'Opening a second location',
  'operational-excellence':'Orders get stuck at handoffs',
  'program-recovery':'Our project is behind schedule',
  'cost-optimization':'Reduce software spending',
  'technology-strategy':'Replace our legacy ERP',
  'ai-automation':'AI for repetitive data entry',
  'it-vendor-optimization':'IT support contract renewal costs',
  'mergers-acquisitions':'Integrating two companies after a merger',
  'portfolio-operations':'Private equity investment thesis',
  'product-development':'Product adoption and churn',
  'executive-leadership':'Our CIO is leaving and we need interim leadership',
  websites:'Our website needs more leads'
};
test('guide routes all twelve catalog scenarios and avoids guessing on unrelated text',()=>{
  assert.deepEqual(Object.keys(examples).sort(),catalog.map(s=>s.slug).sort());
  for (const [slug,text] of Object.entries(examples)) assert.equal(recommend(text)[0],slug,text);
  assert.deepEqual(recommend('Can we talk about a decision?'),[]);
  assert.equal(recommend('AI and our website').length,2);
});
test('guide keeps visitor wording and excludes empty optional fields',()=>{
  assert.equal(draft(' Our project stalled. ','','','Can we talk?'),'Hi Tim,\n\nOur project stalled.\n\nCan we talk?');
  assert.match(draft('A','B','Friday','C'),/B\n\nTiming: Friday/);
});
