// This public endpoint accepts a small, fixed vocabulary only. No visitor identifiers.
const site = 'https://senhoritaminuto.com.br';
const categories = new Set(['ok','open','stuck','result','format','other','feature',
  'clarity','find','design','correction','topic','example','movie','problem','accessibility']);
const maxBytes = 180;

export function valid(data) {
  return data && typeof data === 'object' && !Array.isArray(data) &&
    Object.keys(data).length === 3 && ['pt','en'].includes(data.language) &&
    categories.has(data.choice) && typeof data.page === 'string' &&
    /^(portal|util|futebolando|orif)\.[a-z0-9-]{1,68}$/.test(data.page);
}

async function payload(request) {
  const body = request.body?.getReader();
  if (!body) return;
  const bytes = new Uint8Array(maxBytes);
  let count = 0;
  for (;;) {
    const {done, value} = await body.read();
    if (done) break;
    if (count + value.length > maxBytes) { await body.cancel(); return; }
    bytes.set(value, count);
    count += value.length;
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0, count)));
}

export function createHandler(record, clock = Date.now) {
  // A bounded per-instance burst limit in addition to the per-counter database cap.
  let minute = -1, requests = 0;
  return async function handle(request) {
    const headers = new Headers({'Cache-Control':'no-store', 'Vary':'Origin',
      'X-Content-Type-Options':'nosniff', 'X-Robots-Tag':'noindex'});
    const reply = status => new Response(null, {status,headers});
    if (request.headers.get('origin') !== site) return reply(403);
    headers.set('Access-Control-Allow-Origin',site);
    if (request.method === 'OPTIONS') {
      headers.set('Access-Control-Allow-Methods','POST');
      headers.set('Access-Control-Allow-Headers','Content-Type');
      headers.set('Access-Control-Max-Age','3600');
      return reply(204);
    }
    if (request.method !== 'POST') return reply(405);
    if (new URL(request.url).search || !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
      request.headers.get('content-type') || '')) return reply(415);
    if (Number(request.headers.get('content-length')) > maxBytes) return reply(413);
    const tick = Math.floor(clock() / 60000);
    if (minute !== tick) { requests = 0; minute = tick; }
    if (++requests > 120) return reply(429);
    let data;
    try { data = await payload(request); } catch { return reply(400); }
    if (!valid(data)) return reply(400);
    try { return reply(await record(data) === true ? 204 : 422); }
    catch { return reply(503); }
  };
}
