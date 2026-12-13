(() => {
  const get = id => document.getElementById(id);
  const space = get('space');
  const frequency = get('frequency');
  const day = get('day');
  const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  const rate = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  function updateEstimate() {
    if (!space.value || !space.validity.valid) {
      space.setAttribute('aria-invalid', 'true');
      get('cost').textContent = 'Check the office size';
      get('math').textContent = 'Use a whole number from 500 to 100,000.';
      get('plan').textContent = 'We’ll confirm the size of the space at the walkthrough.';
      return;
    }
    space.removeAttribute('aria-invalid');
    const perVisit = Math.max(7500, space.valueAsNumber * 3) / 100;
    const visits = Number(frequency.value);
    const monthly = dollars.format(perVisit * visits * 52 / 12);
    get('cost').textContent = monthly + ' / month';
    get('math').textContent = rate.format(perVisit) + ' per visit · ' +
      (visits === 1 ? 'Once a week' : visits + ' visits per week');
    get('plan').textContent = space.valueAsNumber.toLocaleString('en-US') +
      ' sq ft · ' + frequency.selectedOptions[0].text + ' · ' + monthly + ' per month';
  }

  const today = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Chicago', month: 'numeric', day: 'numeric', year: 'numeric'
  }).formatToParts(new Date());
  const part = type => Number(today.find(item => item.type === type).value);
  const date = new Date(Date.UTC(part('year'), part('month') - 1, part('day')));
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric'
  });
  while (day.options.length < 5) {
    date.setUTCDate(date.getUTCDate() + 1);
    if (date.getUTCDay() > 0 && date.getUTCDay() < 6) {
      day.add(new Option(dateLabel.format(date), date.toISOString().slice(0, 10)));
    }
  }
  space.addEventListener('input', updateEstimate);
  frequency.addEventListener('change', updateEstimate);
  get('confirm').addEventListener('click', () => {
    const time = document.querySelector('input[name="time"]:checked').value;
    get('selection').textContent = day.selectedOptions[0].text + ' at ' + time + ' Central · 30 minutes';
    get('picker').hidden = true;
    get('confirmation').hidden = false;
    get('confirmation-title').focus();
  });
  get('edit').addEventListener('click', () => {
    get('confirmation').hidden = true;
    get('picker').hidden = false;
    day.focus();
  });
  updateEstimate();
  get('tools').hidden = false;
  if (location.hash === '#quote' || location.hash === '#visit') {
    get(location.hash.slice(1)).scrollIntoView();
  }
})();
