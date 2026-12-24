// Same-origin A2A client. Never forward the message to another site or follow a redirect.
const panel = document.querySelector('#engagement-pilot');
if (panel && (location.origin === "https://rgesol.com" || ['127.0.0.1','localhost','[::1]'].includes(location.hostname))) {
  const el = id => panel.querySelector('#'+id);
  const samples = panel.querySelectorAll('[data-sample]');
  const need = el('need'), ask = el('ask'), choices = el('choices'), note = el('note');
  let options = [], drafts = [], revision = 0;
  const localPath = url => {
    const parsed = new URL(url);
    if (parsed.origin !== 'https://rgesol.com') throw Error();
    return parsed.pathname + parsed.search;
  };
  function reset() {
    revision++;
    options = [];
    drafts = [];
    choices.replaceChildren();
    note.value = '';
    el('progress').textContent = '';
    el('copied').textContent = '';
    el('response').hidden = el('review').hidden = el('unsure').hidden = true;
    el('empty').hidden = false;
    el('exchange').textContent = 'Run an example to see the request and response.';
    for (const b of samples) b.setAttribute('aria-pressed',String(need.value === b.dataset.sample));
    ask.disabled = false;
  }
  function show(index) {
    const item = options[index];
    el('service').href = localPath(item.source);
    el('service').textContent = item.service;
    el('fit').textContent = item.fit;
    el('mode').href = localPath(item.mode.url);
    el('mode').textContent = item.mode.name;
    el('approach').textContent = item.mode.description;
    el('outputs').replaceChildren(...item.outputs.map(label => {
      const li = document.createElement('li');
      li.textContent = label;
      return li;
    }));
    el('question').textContent = item.question;
    el('contact').href = localPath(item.contact);
    note.value = drafts[index];
    el('copied').textContent = '';
    el('response').hidden = el('review').hidden = false;
  }
  for (const button of samples) button.onclick = () => {
    need.value = button.dataset.sample;
    reset();
  };
  need.oninput = reset;
  choices.onchange = () => show(choices.selectedIndex);
  note.oninput = () => {
    drafts[choices.selectedIndex] = note.value;
    el('copied').textContent = '';
  };
  el('clear').onclick = () => { need.value = ''; reset(); need.focus(); };
  el('copy-note').onclick = async () => {
    if (!note.value.trim()) { el('copied').textContent = 'Write a note before copying.'; return; }
    try {
      await navigator.clipboard.writeText(note.value);
      el('copied').textContent = 'Draft copied. Paste it into the message field to review it again.';
    } catch {
      note.select();
      el('copied').textContent = 'The draft is selected. Use your keyboard to copy it.';
    }
  };
  ask.onclick = async () => {
    const text = need.value.trim();
    if (!text) { el('progress').textContent = 'Describe the situation first.'; need.focus(); return; }
    reset();
    const current = revision;
    ask.disabled = true;
    el('progress').textContent = 'Looking up RGE’s capabilities…';
    try {
      const opts = {redirect:'error',cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)};
      const response = await fetch('/.well-known/agent-card.json',opts);
      if (!response.ok) throw Error();
      const card = await response.json();
      const endpoint = card.supportedInterfaces.find(api => api.protocolBinding === 'HTTP+JSON' &&
        api.protocolVersion === '1.0' && api.url === location.origin+'/a2a');
      if (!endpoint || current !== revision) throw Error();
      const body = {message:{messageId:crypto.randomUUID(),role:'ROLE_USER',parts:[{text}]}};
      const result = await fetch(endpoint.url+'/message:send',{...opts,method:'POST',
        headers:{'Content-Type':'application/json','A2A-Version':endpoint.protocolVersion},
        body:JSON.stringify(body)});
      if (result.status === 429 && current === revision) {
        el('progress').textContent = 'Too many requests. Please try again in a minute.';
        return;
      }
      if (!result.ok) throw Error();
      const answer = await result.json();
      if (current !== revision) return;
      const plan = answer.message.parts.find(part=>part.mediaType==='application/json')?.data;
      if (answer.message.role !== 'ROLE_AGENT' || plan?.requiresHumanReview !== true || !Array.isArray(plan.options)) throw Error();
      el('exchange').textContent = 'GET /.well-known/agent-card.json\n'+JSON.stringify(endpoint,null,2)
        +'\n\nPOST /a2a/message:send\n'+JSON.stringify(body,null,2)+'\n\nHTTP 200\n'+JSON.stringify(answer,null,2);
      options = plan.options;
      el('empty').hidden = true;
      if (options.length) {
        drafts = options.map(o=>o.draft);
        choices.replaceChildren(...options.map(o=>new Option(o.service,o.service)));
        el('choose').hidden = options.length < 2;
        show(0);
        el('progress').textContent = options.length === 1 ? 'One match. Review the draft below.' : 'Two matches. Compare them before choosing a draft.';
      } else {
        el('unsure').hidden = false;
        el('progress').textContent = 'No clear match. No draft was created.';
      }
      if (matchMedia('(max-width:740px)').matches) panel.querySelector('.answer').scrollIntoView({block:'start'});
    } catch {
      if (current !== revision) return;
      el('progress').textContent = 'The pilot is unavailable. Try again or browse the services below.';
    } finally {
      if (current === revision) ask.disabled = false;
    }
  };
  el('pilot-form').hidden = false;
}
