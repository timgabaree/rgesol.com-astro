import type { Commerce } from './msp-orders.ts';
import { canSell, canOfferPayPal, hasPayPal, deliver } from './msp-orders.ts';

// Dedicated application per environment. Never trust a browser redirect or a buyer-supplied price.
const sku='rge-msp-v1';
const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow'};
function done(status:number){return new Response(null,{status,headers});}
const api=(env:Commerce)=>env.ENVIRONMENT==='production'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
const id=(s?:string):s is string=>Boolean(s&&/^[A-Z0-9]{10,32}$/.test(s));
interface Money{currency_code?:string;value?:string}
const valid=(m?:Money)=>m?.currency_code==='USD' && m.value==='49.00';
interface Order {
  id:string;intent:string;status:string;
  purchase_units?:{reference_id?:string;custom_id?:string;amount?:Money;payee?:{merchant_id?:string};
    payments?:{captures?:{id:string;status:string;amount?:Money}[]}}[];
  payment_source?:{paypal?:{email_address?:string}};payer?:{email_address?:string};
}
interface Notice {
  event_type?:string;
  resource?:{id?:string;supplementary_data?:{related_ids?:{order_id?:string}}};
}
async function client(env:Commerce) {
  const auth=await fetch(api(env)+'/v1/oauth2/token',{
    method:'POST',redirect:'error',signal:AbortSignal.timeout(6000),
    headers:{Authorization:'Basic '+btoa(env.PAYPAL_CLIENT_ID+':'+env.PAYPAL_CLIENT_SECRET),'Content-Type':'application/x-www-form-urlencoded'},
    body:'grant_type=client_credentials'
  });
  if(!auth.ok)throw Error('Payment service unavailable');
  const token=(await auth.json<{access_token?:string}>()).access_token;
  if(!token)throw Error('No access token');
  return async function call<T>(path:string,payload?:unknown,key?:string):Promise<T>{
    const res=await fetch(api(env)+path,{
      method:payload?'POST':'GET',redirect:'error',signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...(key?{'PayPal-Request-Id':key}:{})},
      body:payload?JSON.stringify(payload):undefined
    });
    if(!res.ok)throw Error('Payment service returned '+res.status);
    return res.json<T>();
  };
}
export async function startPayPal(request:Request,env:Commerce) {
  if(request.method!=='POST')return done(405);
  const origin=new URL(request.url).origin;
  if(request.headers.get('origin')!==origin || request.headers.get('x-rge-checkout')!=='msp-kit')return done(403);
  if(!canOfferPayPal(env)||!await canSell(env))return done(404);
  const key=request.headers.get('CF-Connecting-IP');
  if(!key || !(await env.MSP_PAYPAL_LIMIT!.limit({key})).success)return done(429);
  const call=await client(env);
  const order=await call<{id:string;links?:{rel:string;href:string}[]}>('/v2/checkout/orders',{
    intent:'CAPTURE',
    purchase_units:[{reference_id:sku,custom_id:sku,description:'MSP Renewal Decision Kit, 11-page PDF',
      amount:{currency_code:'USD',value:'49.00'}}],
    payment_source:{paypal:{experience_context:{
      brand_name:'RGE Solutions',shipping_preference:'NO_SHIPPING',user_action:'PAY_NOW',
      return_url:origin+'/msp-paypal-return',cancel_url:origin+'/msp-renewal-kit?payment=cancelled'
    }}}
  },crypto.randomUUID());
  const href=order.links?.find(l=>l.rel==='payer-action'||l.rel==='approve')?.href;
  if(!href||!id(order.id))return done(503);
  const host=env.ENVIRONMENT==='production'?'https://www.paypal.com':'https://www.sandbox.paypal.com';
  const url=new URL(href);
  if(url.origin!==host || url.username || url.password)return done(503);
  return Response.json({url:url.href},{headers});
}

export async function paypalEvent(request:Request,env:Commerce){
  if(request.method!=='POST')return done(405);
  if(!hasPayPal(env)||!env.MSP_STORE || !['staging','production'].includes(env.ENVIRONMENT||''))return done(503);
  const h=request.headers;
  if(Number(h.get('content-length'))>256000)return done(413);
  const proof={
    transmission_id:h.get('paypal-transmission-id'),transmission_time:h.get('paypal-transmission-time'),
    cert_url:h.get('paypal-cert-url'),auth_algo:h.get('paypal-auth-algo'),transmission_sig:h.get('paypal-transmission-sig')
  };
  if(Object.values(proof).some(v=>!v||v.length>4096))return done(400);
  const raw=await request.text();
  if(raw.length>256000)return done(413);
  let event:Notice;
  try{event=JSON.parse(raw);}catch{return done(400);}
  const approved=event?.event_type==='CHECKOUT.ORDER.APPROVED';
  if(!approved && event?.event_type!=='PAYMENT.CAPTURE.COMPLETED')return done(204);
  const orderId=approved?event.resource?.id:event.resource?.supplementary_data?.related_ids?.order_id;
  if(!id(orderId))return done(400);
  const call=await client(env);
  const verified=await call<{verification_status?:string}>('/v1/notifications/verify-webhook-signature',
    {...proof,webhook_id:env.PAYPAL_WEBHOOK_ID,webhook_event:event});
  if(verified.verification_status!=='SUCCESS')return done(400);
  const path='/v2/checkout/orders/'+orderId;
  const order=await call<Order>(path);
  const units=order.purchase_units;
  if(order.id!==orderId || order.intent!=='CAPTURE' || units?.length!==1 ||
    units[0].reference_id!==sku || units[0].custom_id!==sku)return done(204);
  const unit=units[0];
  if(unit.payee?.merchant_id!==env.PAYPAL_MERCHANT_ID || !valid(unit.amount))return done(422);
  if(approved){
    // Retried approvals use the same capture request ID. Only a completed capture can trigger email.
    if(order.status==='APPROVED')await call(path+'/capture',{},'rge-'+orderId);
    return done(204);
  }
  const capture=unit.payments?.captures?.find(c=>c.id===event.resource?.id);
  if(!capture || !id(capture.id))return done(503);
  if(capture.status==='REFUNDED'||capture.status==='PARTIALLY_REFUNDED'||capture.status==='REVERSED')return done(204);
  if(order.status!=='COMPLETED'||capture.status!=='COMPLETED')return done(503);
  if(!valid(capture.amount))return done(422);
  return deliver(env,'pp-'+capture.id,order.payment_source?.paypal?.email_address||order.payer?.email_address);
}
