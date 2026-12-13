import type { Env } from './contact.ts';

// Provision one private KV binding per environment. No kit bytes belong in the Astro build.
export type Commerce = Env & {
  MSP_STORE?: KVNamespace;
  MSP_LINK_ID?: string;
  MSP_PAYMENT_URL?: string;
  MSP_SIGNING_SECRET?: string;
  MSP_OPEN?: string;
  MSP_PAYPAL_OPEN?: string;
  PAYPAL_CLIENT_ID?: string;
  PAYPAL_CLIENT_SECRET?: string;
  PAYPAL_MERCHANT_ID?: string;
  PAYPAL_WEBHOOK_ID?: string;
  MSP_PAYPAL_LIMIT?: RateLimit;
};
const enc = new TextEncoder();
const file = 'msp-kit-v1.pdf';
const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, nofollow' };
function done(status: number) { return new Response(null, { status, headers }); }

export function hasPayPal(env:Commerce){
 return Boolean(env.PAYPAL_CLIENT_ID && env.PAYPAL_CLIENT_SECRET && env.PAYPAL_MERCHANT_ID && env.PAYPAL_WEBHOOK_ID);
}
export async function canSell(env:Commerce){
 const mode=env.ENVIRONMENT==='production'?'live':env.ENVIRONMENT==='staging'?'test':null;
 return Boolean(mode && env.MSP_OPEN===mode && env.MSP_STORE && env.RESEND_API_KEY && env.CONTACT_FROM &&
    env.CONTACT_TO && await env.MSP_STORE.get('ready:v1')==='1');
}
export function canOfferPayPal(env:Commerce){
 return Boolean(hasPayPal(env) && env.MSP_PAYPAL_LIMIT && env.MSP_PAYPAL_OPEN===(env.ENVIRONMENT==='production'?'live':'test'));
}
export async function checkout(request: Request, env: Commerce) {
  if (request.method !== 'GET') return done(405);
  if (!await canSell(env))return done(404);
  const test = env.ENVIRONMENT !== 'production';
  const link = env.MSP_PAYMENT_URL || '';
  const url = env.MSP_SIGNING_SECRET && env.MSP_LINK_ID?.startsWith('plink_') &&
      /^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_-]+$/.test(link) && test===link.includes('/test_') ? link : null;
  const paypal=canOfferPayPal(env);
  if(!url&&!paypal)return done(404);
  return Response.json({url, paypal, test}, {headers});
}

async function verified(body:string, signature:string, secret:string) {
  const parts = signature.split(',').map(s=>s.trim().split('='));
  const t = parts.find(([k])=>k==='t')?.[1];
  if (!t || !/^\d+$/.test(t) || Math.abs(Date.now()/1000 - Number(t))>300) return false;
  const key = await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['verify']);
  for (const [k,v] of parts) {
    if(k!=='v1' || !v || !/^[a-f0-9]{64}$/i.test(v)) continue;
    const bytes = Uint8Array.from(v.match(/../g)!,pair=>parseInt(pair,16));
    if(await crypto.subtle.verify('HMAC',key,bytes,enc.encode(t+'.'+body))) return true;
  }
  return false;
}

interface PaidEvent {
  type:string; livemode:boolean;
  data:{ object:{ object:string; id:string; livemode:boolean; payment_link:string; mode:string;
    payment_status:string; amount_subtotal:number; amount_total:number; currency:string;
    total_details?:{amount_discount?:number}; customer_details?:{ email?:string } } };
}
export async function fulfill(request:Request,env:Commerce){
  // Closing new sales must not interrupt delivery of already-paid orders.
  if(request.method!=='POST') return done(405);
  const sig=request.headers.get('stripe-signature');
  if(!sig || !env.MSP_SIGNING_SECRET || !env.MSP_LINK_ID) return done(400);
  if(Number(request.headers.get('content-length'))>256000) return done(413);
  const raw=await request.text();
  if(raw.length>256000 || !await verified(raw,sig,env.MSP_SIGNING_SECRET)) return done(400);
  let event:PaidEvent;
  try{event=JSON.parse(raw);}catch{return done(400);}
  if(!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return done(204);
  const s=event.data?.object;
  const live=env.ENVIRONMENT==='production';
  if(!s || s.object!=='checkout.session' || event.livemode!==live || s.livemode!==live || s.payment_link!==env.MSP_LINK_ID) return done(204);
  if(s.payment_status!=='paid')return done(204);
  if(s.mode!=='payment' || s.currency!=='usd' || s.amount_subtotal!==4900 || !(s.amount_total>=4900) ||
      s.total_details?.amount_discount || !/^cs_(test|live)_[A-Za-z0-9]+$/.test(s.id))return done(422);
  return deliver(env,s.id,s.customer_details?.email);
}

export async function deliver(env:Commerce, reference:string, email?:string){
  const live=env.ENVIRONMENT==='production';
  const recipient=live?email:env.CONTACT_TO;
  if(!recipient || !env.CONTACT_FROM || !env.CONTACT_TO || !env.RESEND_API_KEY || !env.MSP_STORE)return done(503);
  const key='sent:'+reference;
  if(await env.MSP_STORE.get(key))return done(204);
  const data=await env.MSP_STORE.get(file,'arrayBuffer');
  if(!data || data.byteLength<2000 || new TextDecoder().decode(data.slice(0,5))!=='%PDF-')return done(503);
  let binary='';
  const bytes=new Uint8Array(data);
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  const response=await fetch('https://api.resend.com/emails',{
    method:'POST',signal:AbortSignal.timeout(7000),
    headers:{'Content-Type':'application/json','Authorization':'Bearer '+env.RESEND_API_KEY,'Idempotency-Key':'rge-kit/'+reference},
    body:JSON.stringify({from:env.CONTACT_FROM,to:[recipient],reply_to:env.CONTACT_TO,
      subject:(live?'':'[TEST] ')+'Your MSP Renewal Decision Kit from RGE Solutions',
      text:'Thank you for your order. Your 11-page kit is attached for internal use at one organization. Save a copy and open it in a PDF reader that supports forms. Run the numbers at https://rgesol.com/msp-cost-calculator and enter the results in the worksheet. Reply to this email if you need help accessing the file.',
      attachments:[{filename:'MSP-Renewal-Decision-Kit.pdf',content:btoa(binary)}]})
  });
  if(!response.ok)return done(503);
  const result=await response.json<{id?:string}>();
  if(!result.id)return done(503);
  await env.MSP_STORE.put(key,JSON.stringify({receipt:result.id,accepted:Date.now()}),{expirationTtl:90*86400});
  return done(204);
}
