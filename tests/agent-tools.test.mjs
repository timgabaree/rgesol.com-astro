import {test} from 'node:test';
import assert from 'node:assert/strict';
import {agents} from '../worker/agents.ts';
import {toolsFor} from '../public/js/agent-tools.js';
import {GET} from '../src/pages/agent-catalog.json.js';
const catalog=await GET().json();
const tools=toolsFor(catalog);
const call=(name,params)=>tools.find(t=>t.name===name).execute(params);
const assets={fetch:async()=>Response.json(catalog)};
const origin=catalog.origin;
test('catalog exposes only supported public entries, human-reviewed drafts and valid details',()=>{
  assert.equal(catalog.items.length,12);
  assert.equal(tools.length,6);
  assert.equal(new Set(catalog.items.map(s=>s.id)).size,12);
  for(const {id,contact,url} of catalog.items){
    const note=call('prepare_inquiry',{id});
    assert(note.requiresHumanReview && note.contact===contact);
    assert.equal(new URL(contact).origin,origin);
    assert.equal(call('get_service_details',{id}).url,url);
  }
  assert.throws(()=>call('prepare_inquiry',{id:'unknown'}));
  assert.throws(()=>call('prepare_inquiry',{id:catalog.items[0].id,send:true}));
  if(catalog.records){
    assert(!/segments|rights_review|transcriptText/.test(JSON.stringify(catalog.records)));
    for(const row of catalog.records)assert.equal(call('get_source',{record:row.id}).title,row.title);
  }
});
test('public discovery is read only, same-origin and requires a production limiter for public A2A',async()=>{
  const run=(path,init)=>agents(new Request(origin+path,init),assets,false);
  assert.equal(await run('/.well-known/agent-card.json'),undefined);
  assert.equal(await run('/a2a/message:send'),undefined);
  assert.equal(await run('/contact-submit'),undefined);
  assert.equal((await run('/mcp')).status,405);
  assert.equal((await run('/mcp',{method:'POST',headers:{origin:'https://example.org'}})).status,403);
  assert.equal((await run('/mcp',{method:'POST',body:'text'})).status,415);
  const manifest=await (await run('/agent-tools.json')).json();
  assert.equal(manifest.tools.length,tools.length);
  assert(manifest.tools.every(t=>t.annotations.readOnlyHint&&!t.annotations.destructiveHint));
});
test('WebMCP registers matching browser tools and returns structured results',async()=>{
  const stub={document:{},navigator:{},window:{addEventListener(){}}};
  for(const [key,value] of Object.entries(stub))Object.defineProperty(globalThis,key,{value,configurable:true});
  const {register}=await import('../public/js/webmcp.js');
  const available=[];
  await register({registerTool(t){available.push(t)}},catalog,new AbortController().signal);
  assert.deepEqual(available.map(t=>t.name),tools.map(t=>t.name));
  assert.equal((await available[0].execute({})).items.length,12);
  assert((await available[1].execute({id:'unknown'})).error);
});
test('RGE local A2A stays on loopback and returns only a service suggestion',async()=>{
  const base='http://127.0.0.1:8821';
  const card=await (await agents(new Request(base+'/.well-known/agent-card.json'),assets,true)).json();
  const api=card.supportedInterfaces[0];
  const body=JSON.stringify({message:{messageId:'local-test',role:'ROLE_USER',parts:[{text:'Our project is behind schedule.'}]}});
  const answer=await agents(new Request(api.url+'/message:send',{method:'POST',headers:{'A2A-Version':api.protocolVersion,'Content-Type':'application/json','Content-Length':String(body.length)},body}),assets,true);
  const {message}=await answer.json();
  assert.equal(message.role,'ROLE_AGENT');
  assert.match(message.parts[0].text,/program-recovery/);
  assert.equal(await agents(new Request(origin+'/.well-known/agent-card.json'),assets,true),undefined);
});
test('three-year estimates use annual and setup costs',()=>{
  const data=call('calculate_msp_costs',{renewalAnnual:350000,sharedAnnual:250000,inHouseAnnual:300000,sharedSetup:80000});
  assert.deepEqual(data.totals.map(x=>x.cost),[1050000,830000,900000]);
  assert.deepEqual(data.lowest,['shared']);
});

test('the visible source list supplies direct sources and inquiry drafts retain their public page',async()=>{
  const {default:guide}=await import('../src/data/agent-examples.json',{with:{type:'json'}});
  const urls=new Set([...catalog.items,...(catalog.records||[]),...(catalog.engagements||[])].flatMap(row=>Object.values(row)));
  for(const [label,url] of guide.sourceLinks)assert(label && urls.has(url),url);
  for(const item of catalog.items)assert.equal(call('prepare_inquiry',{id:item.id}).url,item.url);
});
