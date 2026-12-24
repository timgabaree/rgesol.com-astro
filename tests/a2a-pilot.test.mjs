import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agents } from '../worker/agents.ts';
import { GET } from '../src/pages/agent-catalog.json.js';

const origin='http://127.0.0.1:8922';
const catalog=await GET().json();
const assets={fetch:async request=>{
  assert.equal(request.url,origin+'/agent-catalog.json');
  return Response.json(catalog);
}};
const invoke=(body,headers={},local=true,source=assets)=>agents(new Request(origin+'/a2a/message:send',{
  method:'POST',headers:{'Content-Type':'application/json','A2A-Version':'1.0',
    'Content-Length':String(Buffer.byteLength(body)),...headers},body
}),source,local);
const question=text=>JSON.stringify({message:{messageId:'demo',role:'ROLE_USER',parts:[{text}]}});
const cases=['scaling to a second location','operational bottlenecks','project delay','reduce spending','technology roadmap','AI automation','vendor renewal','merger integration','private equity portfolio','product adoption','interim CIO','website design'];

test('A2A covers each catalog service and returns a reviewable draft',async()=>{
  for (const [i,text] of cases.entries()) {
    const service=catalog.items[i];
    const res=await invoke(question(text));
    assert.equal(res.status,200);
    assert.equal(res.headers.get('Cache-Control'),'no-store');
    const {message}=await res.json();
    const plan=message.parts[1].data;
    assert.equal(plan.requiresHumanReview,true);
    assert.equal(plan.options[0].source,service.url,text);
    assert.equal(plan.options[0].contact,service.contact);
    assert(plan.options[0].draft.includes(text));
    assert(plan.options[0].outputs.length>0);
    assert.equal(plan.options[0].question,service.question);
    assert(catalog.engagements.some(x=>x.name===plan.options[0].mode.name));
  }
});
test('no invented scope for unknown work and no more than two options',async()=>{
  for(const [text,count] of [['unsure',0],['vendor renewal and operational bottlenecks',2]]){
    const {message}=await (await invoke(question(text))).json();
    assert.equal(message.parts[1].data.options.length,count);
  }
});
test('reject unsupported or cross-origin requests and require explicit production configuration',async()=>{
  const body=question('vendor renewal');
  assert.equal(await invoke(body,{},false),undefined);
  assert.equal((await invoke(body,{Origin:'https://example.org'})).status,403);
  assert.equal((await invoke(body,{'A2A-Version':'0.3'})).status,400);
  assert.equal((await invoke(body,{'Content-Type':'text/html'})).status,415);
  assert.equal((await invoke(question('x'.repeat(4500)))).status,413);
  for(const invalid of ['{}','{',question('  '),question('x'.repeat(501)),body.replace('ROLE_USER','ROLE_AGENT'),
    body.replace('"role"', '"taskId":"no","role"'), body.replace('"text"', '"url":"https://example.org","text"'),
    JSON.stringify({...JSON.parse(body),configuration:{pushNotificationConfig:{}}})]){
    assert.equal((await invoke(invalid)).status,400);
  }
  assert.equal((await invoke(body,{},true,{fetch:async()=>new Response(null,{status:503})})).status,503);
});

test('public planner needs canonical HTTPS, human review and a working rate limit',async()=>{
  const body=question('vendor renewal');
  const run=(base,success)=>agents(new Request(base+'/a2a/message:send',{method:'POST',
    headers:{'Content-Type':'application/json','A2A-Version':'1.0','CF-Connecting-IP':'192.0.2.1',
      'Content-Length':String(body.length)},body}),{fetch:async()=>Response.json(catalog)},false,
    {limit:async()=>({success})});
  assert.equal(await run('https://example.com',true),undefined);
  assert.equal((await run(catalog.origin,false)).status,429);
  const {message}=await (await run(catalog.origin,true)).json();
  assert.equal(message.parts[1].data.requiresHumanReview,true);
});
