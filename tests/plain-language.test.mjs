import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { TOPICS } from '../worker/contact.ts';

const source = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('home identifies projected savings and attributes results to Tim leadership experience', async () => {
  const home = parse(await source('src/pages/index.astro'));
  const proof = home.querySelector('#proof');
  assert.match(home.querySelector('#home').textContent, /I’m Tim Gabaree/);
  assert.match(proof.textContent, /Two examples from my leadership work/);
  assert.match(proof.textContent, /\$25 million in projected savings over three years/);
  assert.match(proof.textContent, /\$115 million federal program/);
  assert.ok(proof.querySelector('a[href="/about#program-recovery"]'));
  assert.ok(proof.querySelector('a[href="/about#spending"]'));
  assert.match(home.querySelector('#approach').textContent, /short written brief/);
});

test('About is complete and all three search descriptions match structured page descriptions', async () => {
  const about = await source('src/pages/about.astro');
  assert.match(about, /I’m Tim Gabaree, founder of RGE Solutions/);
  assert.match(about, /earlier leadership roles/);
  assert.match(about, /\$25 million in projected savings over three years/);
  assert.doesNotMatch(about, /currently being prepared|In the meantime/);
  const metadata = JSON.parse(await source('src/data/page-meta.json'));
  for (const name of ['index', 'about', 'contact']) {
    const head = parse(metadata[name].head);
    const description = head.querySelector('meta[name="description"]').getAttribute('content');
    assert.equal(head.querySelector('meta[property="og:description"]').getAttribute('content'), description);
    assert.equal(head.querySelector('meta[name="twitter:description"]').getAttribute('content'), description);
    const structured = JSON.parse(head.querySelector('script[type="application/ld+json"]').textContent);
    const page = structured['@graph'].find(item => ['WebPage', 'AboutPage', 'ContactPage'].includes(item['@type']));
    assert.equal(page.description, description);
  }
});

test('only name, email and message are required, and optional topic labels match outgoing email', async () => {
  const contact = parse(await source('src/pages/contact.astro'));
  const options = contact.querySelectorAll('select[name="topic"] option');
  assert.deepEqual(contact.querySelectorAll('[required]').map(field => field.getAttribute('name')), ['name', 'email', 'message']);
  const services = JSON.parse(await source('src/data/services.json'));
  assert.equal(services.length, 12);
  assert.equal(new Set(services.map(s=>s.slug)).size, 12);
  assert.match(await source('src/pages/contact.astro'), /services.map/);
  for (const service of services) assert.equal(TOPICS[service.slug], service.name);
  assert.deepEqual(options.filter(o=>!o.getAttribute('value').includes('{')).map(o=>o.getAttribute('value')), [
    '', 'kit', 'infrastructure-cloud-modernization', 'cybersecurity-compliance-readiness', 'executive-advisory', 'other',
  ]);
  for (const option of options.filter(o=>!o.getAttribute('value').includes('{'))) assert.equal(option.textContent.trim(), TOPICS[option.getAttribute('value')]);
  assert.match(contact.textContent, /timgabaree@rgesol\.com/);
});
