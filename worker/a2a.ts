// A2A 1.0 HTTP+JSON, single-turn subset.
import { toolsFor } from '../public/js/agent-tools.js';

type Item = {
  id: string; name: string; url: string; summary: string; question: string;
  deliverables: string[]; contact: string;
};
type Mode = { name: string; description: string; url: string };
type Catalog = { items: Item[]; engagements: Mode[] };

function engagement(text: string, item: Item, modes: Mode[]) {
  const name = item.id === 'executive-leadership' ? 'Fractional or interim leadership'
    : /\b(implement|implementing|implementation|deploy|roll out|hands.on|train our|pilot)\b/i.test(text) ? 'Hands-on implementation'
    : /\b(ongoing|advisory|regular advice)\b/i.test(text) ? 'Ongoing advisory support'
    : /\b(build|design|create|deliver|launch)\b/i.test(text) ? 'Defined project'
    : 'Focused review';
  const mode = modes.find(row => row.name === name);
  if (!mode) throw Error('Missing engagement');
  const outputs = item.deliverables.length ? item.deliverables : ['A proposed audience, primary action and success measure for the website'];
  const draft = [
    'Hi Tim,', text, 'Could we discuss ' + item.name + '? I’m interested in the “' + mode.name + '” option.',
    ['I’d like to explore the following work', ...outputs.map(value => '• ' + value)].join('\n'),
    'Could we confirm the scope, timing, responsibilities and cost before making a decision?'
  ].join('\n\n');
  return { service: item.name, source: item.url, fit: item.summary, mode, outputs, question: item.question, draft, contact: item.contact };
}

export async function pilot(request: Request, load: () => Promise<unknown>, local: boolean, limit?: RateLimit): Promise<Response | undefined> {
  const { origin, pathname, hostname } = new URL(request.url);
  if (local ? !['localhost','127.0.0.1','[::1]'].includes(hostname) : origin !== 'https://rgesol.com' || !limit) return;
  const reply = (body: unknown, status = 200) => Response.json(body, {
    status, headers: { 'Cache-Control': 'no-store', 'A2A-Version': '1.0' }
  });
  const fail = (message: string, status = 400) => reply({ message }, status);
  if (pathname === '/.well-known/agent-card.json' && request.method === 'GET') {
    return reply({
      name: 'RGE engagement planner', version: '0.2.0',
      description: 'Match a business need to public services and return a draft for human review. Send one plain-text part up to 500 characters. Omit private details. No booking or outreach.',
      supportedInterfaces: [{ url: origin + '/a2a', protocolBinding: 'HTTP+JSON', protocolVersion: '1.0' }],
      capabilities: { streaming: false, pushNotifications: false },
      defaultInputModes: ['text/plain'], defaultOutputModes: ['text/plain','application/json'],
      skills: [{ id: 'recommend-services', name: 'Propose an engagement',
        description: 'Return up to two relevant services, possible scope, questions and editable inquiry drafts.',
        tags: ['consulting','services','planning'], examples: ['Our IT support contract renews in 90 days.'] }]
    });
  }
  if (pathname !== '/a2a/message:send') return;
  if (request.method !== 'POST') return fail('Use POST',405);
  if ((request.headers.get('origin') ?? origin) !== origin) return fail('Invalid origin',403);
  if (!local) {
    const key = request.headers.get('CF-Connecting-IP');
    if (!key || !limit) return fail('Unavailable',503);
    try {
      if (!(await limit.limit({key})).success) return fail('Please retry in one minute.',429);
    } catch { return fail('Unavailable',503); }
  }
  if (request.headers.get('A2A-Version') !== '1.0') return fail('VersionNotSupportedError');
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') return fail('JSON required',415);
  const length = Number(request.headers.get('content-length'));
  if (!Number.isInteger(length) || length < 1 || length > 4096) return fail('Send a short message',413);
  if (request.headers.has('Content-Encoding')) return fail('Uncompressed JSON required',415);
  const raw = await request.arrayBuffer();
  if (raw.byteLength > 4096) return fail('Send a short message',413);
  let text: string;
  try {
    const body = JSON.parse(new TextDecoder().decode(raw));
    const m = body.message;
    if (Object.keys(body).some(key => key !== 'message') ||
        Object.keys(m).some(key => !['role','messageId','parts'].includes(key)) ||
        m.role !== 'ROLE_USER' || typeof m.messageId !== 'string' || !m.messageId.trim() ||
        !Array.isArray(m.parts) || m.parts.length !== 1 ||
        Object.keys(m.parts[0]).some(key => !['text','mediaType'].includes(key)) ||
        (m.parts[0].mediaType ?? 'text/plain') !== 'text/plain' ||
        typeof m.parts[0].text !== 'string') return fail('Send one plain-text business question.');
    text = m.parts[0].text.trim();
    if (!text || text.length > 500) return fail('Use 1 to 500 characters.');
  } catch { return fail('Invalid message.'); }

  try {
    const catalog = await load() as Catalog;
    const finder = toolsFor(catalog).find(tool => tool.name === 'recommend_services')!;
    const { matches } = finder.execute({query:text}) as {matches: {id:string}[]};
    const options = matches.map(row => engagement(text, catalog.items.find(s => s.id === row.id)!, catalog.engagements));
    const summary = options.length ? options.map(o =>
      [o.service, o.source, o.fit, o.mode.name, o.mode.description, o.question, o.draft].join('\n')
    ).join('\n\n') : 'What decision do you need to make? Add a specific challenge or visit https://rgesol.com/services';
    return reply({ message: { role:'ROLE_AGENT', messageId:crypto.randomUUID(), parts:[
      { text: 'For human review only. No inquiry was sent.\n\n' + summary },
      { mediaType:'application/json', data:{ requiresHumanReview:true, options } }
    ] } });
  } catch { return fail('Service information unavailable. Please try again.',503); }
}
