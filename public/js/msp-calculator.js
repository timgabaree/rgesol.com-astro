(() => {
  'use strict';
  const get = id => document.getElementById(id);
  const fields = Array.from(document.querySelectorAll('[data-cell]'));
  const names = ['Renewal', 'Shared support', 'In-house IT'];
  const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
  const money = cents => '$' + number.format(cents / 100);
  function parse(input) {
    const s = input.value.trim().replace(/^\$\s*/, '');
    if (!/^(?:\d{1,9}|\d{1,3}(?:,\d{3}){1,2})(?:\.\d{1,2})?$/.test(s)) return null;
    return Math.round(Number(s.replaceAll(',', '')) * 100);
  }
  const results = [...document.querySelectorAll('[data-result]')];
  function update() {
    const values = fields.map(parse);
    const valid = !values.includes(null);
    fields.forEach((el,i) => el.setAttribute('aria-invalid', String(values[i] === null && !!el.value.trim())));
    get('mode').textContent = fields.every(el => el.value === el.defaultValue) ? 'Example figures' : 'Your figures';
    get('output').hidden = !valid;
    get('invalid').hidden = valid || fields.every(el => !el.value.trim());
    get('waiting').hidden = valid;
    get('print').disabled = !valid;
    if (!valid) return;
    const annual = names.map((_,i) => values[i] + values[i+3] + values[i+6]);
    const setup = values.slice(9);
    const totals = annual.map((a,i) => a*3 + setup[i]);
    const order = [0,1,2].sort((a,b) => totals[a] - totals[b]);
    const [first,second] = order;
    const min = totals[first];
    const gap = totals[second] - min;
    const lowest = names.filter((_,i) => totals[i] === min);
    get('winning').textContent = gap ? names[first] + ' costs least' : 'Tie at ' + money(min);
    get('delta').textContent = gap ? money(gap) + ' below ' + names[second].toLowerCase() + ' over three years.' : lowest.join(' and ') + ' have the same three-year cost.';
    results.forEach((row,i) => {
      row.classList.toggle('rg-win', totals[i] === min);
      row.querySelector('[data-sum]').textContent = money(totals[i]);
      row.querySelector('.rg-track div').style.width = (100 * totals[i] / Math.max(1,...totals)) + '%';
      const saving = annual[0] - annual[i];
      const extra = setup[i] - setup[0];
      let text = money(annual[i]) + ' per year';
      if (i) {
        if (extra > 0 && saving > 0) {
          const months = extra*12 / saving;
          text += months > 36 ? ' · Payback beyond 36 months' : ' · Payback by month ' + Math.ceil(months);
        } else if (extra > 0) text += ' · No payback';
        else if (saving >= 0) text += ' · No upfront premium';
        else text += ' · Higher annual cost';
      }
      row.querySelector('.rg-annual').textContent = text;
    });
    get('sensitivity').textContent = gap ? 'An extra ' + money(gap) + ' in one-time costs for ' + names[first].toLowerCase() + ' would tie the next option.' : 'Compare coverage, handover risk and response times before deciding.';
  }
  let counted = false;
  fields.forEach(el => {
    el.addEventListener('input', update);
    el.addEventListener('blur', () => {
      if (parse(el) !== null) el.value = number.format(parse(el) / 100);
      update();
      if (!counted && !get('output').hidden && get('mode').textContent === 'Your figures') {
        counted = true;
        window.siteAnalytics?.track({ event: 'msp_comparison' });
      }
    });
  });
  get('example').addEventListener('click', () => {fields.forEach(el => el.value=el.defaultValue); update();});
  get('clear').addEventListener('click', () => {fields.forEach(el => el.value=''); update(); fields[0].focus();});
  get('print').addEventListener('click', () => {window.siteAnalytics?.track({event:'msp_print'}); window.print();});
  update();
  get('calculator').hidden=false;
})();
