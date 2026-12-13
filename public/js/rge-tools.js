(() => {
  document.querySelectorAll('[data-event]').forEach(a => a.addEventListener('click', () => {
    window.siteAnalytics?.track({ event: a.dataset.event });
  }));
  const exampleReturn = document.querySelector('#website-example-return');
  if (exampleReturn && new URLSearchParams(location.search).get('from') === 'websites') {
    exampleReturn.hidden = false;
  }
  const purchase = document.querySelector('#purchase');
  if (!purchase || !/^https?:$/.test(location.protocol)) return;
  const paypal=document.querySelector('#paypal');
  const note=document.querySelector('#kit-status');
  const state=new URLSearchParams(location.search).get('payment');
  const message=state==='processing'?'PayPal is processing your order. The kit will go to your PayPal email once payment is confirmed. Please check your receipt before trying again.':
    state==='cancelled'?'PayPal checkout was cancelled.':'';
  if(message)note.textContent=message;
  if(state==='processing')return;
  const unavailable = () => {
    if (!message) note.textContent = 'Online checkout is unavailable. Contact RGE for help with your order.';
  };
  fetch('/msp-checkout',{cache:'no-store'}).then(res=>res.ok ? res.json() : null).then(config=>{
    if(!config)return unavailable();
    const stripe=typeof config.url==='string' && /^https:\/\/buy\.stripe\.com\/[a-zA-Z0-9_-]+$/.test(config.url);
    if(!stripe && !config.paypal)return unavailable();
    if(stripe){
      purchase.href=config.url;
      purchase.textContent=config.test?'Test card checkout':'Buy the kit for $49';
      purchase.hidden=false;
    }
    if(config.paypal){
      paypal.textContent=config.test?'Test PayPal':'Pay with PayPal';
      paypal.hidden=false;
      paypal.addEventListener('click',async()=>{
        paypal.disabled=true;
        note.textContent='Opening PayPal…';
        try{
          const res=await fetch('/msp-paypal-start',{method:'POST',headers:{'X-RGE-Checkout':'msp-kit'},cache:'no-store'});
          if(!res.ok)throw Error();
          const url=new URL((await res.json()).url);
          if(url.origin!==(config.test?'https://www.sandbox.paypal.com':'https://www.paypal.com')||url.username||url.password)throw Error();
          location.assign(url.href);
        }catch{
          paypal.disabled=false;
          note.textContent='PayPal could not open. Please try again later or contact RGE.';
          document.querySelector('#kit-question').hidden=false;
        }
      });
      window.addEventListener('pageshow',()=>{paypal.disabled=false;});
    }
    document.querySelector('#kit-question').hidden=true;
    const help=config.test?'Sandbox only. Use test accounts and test details.':(stripe?'Stripe processes card payments. ':'')+'We email the kit after payment.'+(config.paypal?' PayPal orders go to the email on your PayPal account.':'');
    note.textContent=[message,help].filter(Boolean).join(' ');
  }).catch(unavailable);
})();
