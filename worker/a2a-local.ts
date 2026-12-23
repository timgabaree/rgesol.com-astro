// Loopback-only, single-turn A2A 1.0 HTTP+JSON pilot. No remote agents, tasks, callbacks or persistence.
import {toolsFor} from '../public/js/agent-tools.js';
export async function pilot(request:Request,load:()=>Promise<unknown>):Promise<Response|undefined>{
  const {origin,pathname,searchParams,hostname}=new URL(request.url);
  if(!['localhost','127.0.0.1','[::1]'].includes(hostname)) return;
  if(pathname==='/.well-known/agent-card.json' && request.method==='GET'){
    return Response.json({name:'RGE service finder (local pilot)',version:'0.1.0',
      description:'Find relevant public services for a business problem. No delegation, booking or outreach.',
      supportedInterfaces:[{url:origin+'/a2a',protocolBinding:'HTTP+JSON',protocolVersion:'1.0'}],
      capabilities:{streaming:false,pushNotifications:false},defaultInputModes:['text/plain'],defaultOutputModes:['text/plain'],
      skills:[{id:'recommend-services',name:'Find RGE services',description:'Match one short business question to public RGE services.',tags:['consulting','services']}]});
  }
  if(pathname!=='/a2a/message:send') return;
  const fail=(message:string,status=400)=>Response.json({message},{status});
  if(request.method!=='POST')return fail('Use POST',405);
  if((request.headers.get('origin')??origin)!==origin) return fail('Invalid origin',403);
  if((request.headers.get('A2A-Version')??searchParams.get('A2A-Version'))!=='1.0')return fail('VersionNotSupportedError');
  if(!request.headers.get('content-type')?.startsWith('application/json'))return fail('JSON required',415);
  if(!request.headers.has('content-length')||Number(request.headers.get('content-length'))>4096)return fail('Send a short message',413);
  try{
    const {message,configuration}=await request.json<{message:{role:string,messageId:string,parts:{text:string}[],taskId?:string},configuration?:unknown}>();
    if(configuration||message.taskId||message.role!=='ROLE_USER'||!message.messageId||message.parts.length!==1) return fail('Only single user text messages are supported');
    const finder=toolsFor(await load()).find(tool=>tool.name==='recommend_services')!;
    const {matches}=finder.execute({query:message.parts[0].text}) as {matches:Array<{name:string,summary:string,url:string}>};
    const text=matches.map(item=>item.name+' — '+item.summary+' '+item.url).join('\n')||'Browse the service directory at https://rgesol.com/services';
    return Response.json({message:{role:'ROLE_AGENT',messageId:crypto.randomUUID(),parts:[{text}]}},{headers:{'Cache-Control':'no-store'}});
  }catch{return fail('Provide one text part of up to 500 characters');}
}
