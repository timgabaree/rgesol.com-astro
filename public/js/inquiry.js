import {recommend,draft} from './guide.js';

const byId = id => document.getElementById(id);
const guide = byId('guide');
const panel = guide.querySelector('details');
const situation = byId('situation');
const direction = byId('direction');
const message = byId('message');
const topic = byId('topic');
const alternative = byId('alternative');
const error = byId('guide-error');
const options = Array.from(direction.options);
const option = slug => options.find(item=>item.value===slug);
let matches = [];
let applied = '';
let previous = '';
const requests = {
  'business-transformation':'Could we talk through what needs to change as we grow?',
  'operational-excellence':'Could you help us find where work slows down and decide what to fix first?',
  'program-recovery':'Could we discuss what it would take to get delivery back on track?',
  'cost-optimization':'Could you help us identify savings and weigh the impact on service?',
  'technology-strategy':'Could we look at our technology options and decide which investments to prioritize?',
  'ai-automation':'Could you help us decide where automation would be worth trying and how to measure the results?',
  'it-vendor-optimization':'Could you help us compare coverage, costs and risks before we commit?',
  'mergers-acquisitions':'Could we discuss what to protect during the transition and what to bring together first?',
  'portfolio-operations':'Could you help us translate our investment goals into operating priorities?',
  'product-development':'Could we explore which product or service changes would help us win and keep customers?',
  'executive-leadership':'Could we talk about the leadership support we need and how a handoff would work?',
  websites:'Could we discuss how the website could better serve potential customers?'
};
function warn(text='') {
  error.hidden = !text;
  error.textContent = text;
}
function showStep(step) {
  warn();
  byId('describe').hidden = step !== 1;
  byId('refine').hidden = step !== 2;
  guide.querySelectorAll('li').forEach((item,i)=>item.setAttribute('aria-current',i+1===step?'step':'false'));
  (step===1?situation:direction).focus({preventScroll:true});
  guide.scrollIntoView({block:'start'});
}
function explain() {
  const service = direction.selectedOptions[0];
  const data = service.dataset;
  byId('match-label').textContent = matches[0] && service.value===matches[0] ? 'Suggested service' : 'Choose a service or keep it general';
  byId('reason').textContent = data.summary || 'Tim can help you work out where to start.';
  byId('learn').hidden = !data.path;
  byId('learn').href = data.path || '/services';
  byId('follow-up').textContent = data.prompt || 'What would a good outcome look like?';
  const second = option(matches.find(slug=>slug!==service.value));
  alternative.hidden = !second;
  if (second) {
    alternative.textContent = 'Also consider ' + second.textContent;
    alternative.dataset.slug = second.value;
  }
}
guide.querySelectorAll('[data-example]').forEach(button=>{
  button.onclick = () => {
    if (situation.value.trim() && !confirm('Replace your description with this example?')) return;
    situation.value = button.dataset.example;
    warn();
    situation.focus();
  };
});
byId('match').onclick = () => {
  if (!situation.value.trim()) {
    warn('Describe the situation or choose an example to get started.');
    situation.focus();
    return;
  }
  matches = recommend(situation.value);
  direction.value = matches[0] || option(topic.value)?.value || '';
  explain();
  showStep(2);
};
direction.onchange = explain;
alternative.onclick = () => {direction.value=alternative.dataset.slug;explain();direction.focus();};
byId('back').onclick = () => showStep(1);
byId('prepare').onclick = () => {
  const note = draft(situation.value, byId('detail').value, byId('timing').value,
    requests[direction.value] || 'Could we talk about where to start?');
  const base = message.value === applied ? previous : message.value;
  if (base.trim() && !confirm('Keep your existing text and append the guided note below it?')) return;
  const combined = base.trim() ? base+'\n\n'+note : note;
  if (combined.length > message.maxLength) return warn('Your combined note is too long. Shorten it before continuing.');
  previous = base;
  applied = combined;
  message.value = combined;
  topic.value = direction.value;
  topic.dispatchEvent(new Event('change'));
  message.dispatchEvent(new Event('input',{bubbles:true}));
  panel.open = false;
  byId('review-help').hidden = false;
  message.focus({preventScroll:true});
  message.setSelectionRange(0,0);
  message.scrollTop = 0;
  byId('write-note').scrollIntoView({block:'start'});
};
guide.querySelector('aside a').onclick = () => {panel.open=false;byId('name').focus();};
function openGuide() {
  panel.open = true;
  guide.scrollIntoView({block:'start'});
}
byId('revise').onclick = () => {openGuide();showStep(2);};
guide.hidden=false;
window.addEventListener('hashchange',()=>{if(location.hash==='#guide')openGuide();});
if(location.hash==='#guide')openGuide();
