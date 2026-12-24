import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const root='https://rgesol.com';
const get=async(url,options={})=>{
  assert.equal(new URL(url).origin,root);
  const result=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(20000)});
  assert.equal(result.status,200,url);
  return result;
};
const catalog=await (await get(root+'/agent-catalog.json')).json();
assert.deepEqual(catalog.items,JSON.parse(await readFile('dist-production/agent-catalog.json','utf8')).items);
const card=await (await get(root+'/.well-known/agent-card.json')).json();
assert(card.supportedInterfaces.some(i=>i.url===root+'/a2a'&&i.protocolVersion==='1.0'&&i.protocolBinding==='HTTP+JSON'));
const cases=['scaling to a second location','operational bottlenecks','project delay','reduce spending','technology roadmap','AI automation','vendor renewal','merger integration','private equity portfolio','product adoption','interim CIO','website design'];
assert.equal(cases.length,catalog.items.length);
for(const [i,text] of cases.entries()){
  const item=catalog.items[i];
  const res=await get(root+'/a2a/message:send',{method:'POST',
    headers:{'Content-Type':'application/json','A2A-Version':'1.0'},
    body:JSON.stringify({message:{messageId:crypto.randomUUID(),role:'ROLE_USER',parts:[{text}]}})});
  assert.match(res.headers.get('cache-control'),/no-store/);
  const {message}=await res.json();
  assert.equal(message.role,'ROLE_AGENT');
  const {options,requiresHumanReview}=message.parts[1].data;
  assert.equal(requiresHumanReview,true);
  const plan=options[0];
  assert.equal(plan.source,item.url);
  assert.equal(plan.contact,item.contact);
  assert.equal(plan.question,item.question);
  assert(plan.draft.includes(text)&&plan.outputs.length&&plan.mode.name);
  const html=await (await get(item.url)).text();
  assert(html.includes(item.url)&&html.includes('<h1'));
  console.log('Verified',item.name);
}
