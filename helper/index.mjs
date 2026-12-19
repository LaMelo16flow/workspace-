// A tiny MCP server for the workplace page, which cannot reach other websites. It passes along
// pieces of files from Tripo and ElevenLabs, and puts a chosen picture into a Tripo upload slot.
// It keeps nothing and knows no passwords or keys: each link it is given already carries its own permission.
import { Buffer } from 'node:buffer';

const PART = 2 * 1024 * 1024, MAX = 100 * 1024 * 1024;
export const HOSTS = ['tripo3d.ai', 'tripo3d.com', 'elevenlabsusercontent.com'];
const STORE = 'tripo-data.s3.us-west-2.amazonaws.com';

export function allowed(raw) {
  let u;
  try { u = new URL(raw) } catch { throw Error('That is not a web address.') }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || u.port || u.username || u.password || (h !== STORE && !HOSTS.some(d => h === d || h.endsWith('.' + d))))
    throw Error('Only https addresses on Tripo or ElevenLabs are allowed. Got: ' + h);
  return u;
}

export async function part({ url, offset = 0, length = PART }, get = fetch) {
  let u = allowed(String(url));
  offset = Math.floor(Number(offset)); length = Math.floor(Number(length));
  if (!(offset >= 0 && offset < MAX)) throw Error('offset is out of range.');
  if (!(length > 0)) throw Error('length must be above 0.');
  length = Math.min(length, PART);
  let r;
  for (let hop = 0; ; hop++) { // check every redirect too
    r = await get(u, { redirect: 'manual', headers: { range: `bytes=${offset}-${offset + length - 1}` }, signal: AbortSignal.timeout(20000) });
    if (r.status < 300 || r.status > 399) break;
    if (hop === 3) throw Error('Too many redirects.');
    u = allowed(new URL(r.headers.get('location') || '', u).href);
  }
  if (r.status === 416) return { size: Number(r.headers.get('content-range')?.split('/')[1]) || offset, offset, data: '' };
  if (!r.ok) throw Error(r.status === 403 || r.status === 404 ? 'This link has expired or does not exist. Ask for a new one.' : u.hostname + ' answered with error ' + r.status + '.');
  let size = Number(r.headers.get('content-range')?.split('/')[1]) || 0;
  let skip = r.status === 206 ? 0 : offset; // the server ignored the range
  if (r.status !== 206) size = Number(r.headers.get('content-length')) || 0;
  if (size > MAX) throw Error('This file is over 100 MB.');
  const out = [], rd = r.body.getReader(); let n = 0;
  while (n < length) {
    const { done, value } = await rd.read(); if (done) break;
    let v = value; if (skip) { const s = Math.min(skip, v.length); skip -= s; v = v.subarray(s) }
    v = v.subarray(0, length - n); n += v.length; out.push(Buffer.from(v));
  }
  rd.cancel().catch(() => {});
  return { size: size || null, offset, type: r.headers.get('content-type') || '', data: Buffer.concat(out).toString('base64') };
}

export async function putImage({ upload_url, headers = {}, data }, put = fetch) {
  let u; try { u = new URL(String(upload_url)) } catch { throw Error('That is not a web address.') }
  if (u.protocol !== 'https:' || u.port || u.username || u.hostname !== STORE || !u.pathname.startsWith('/creation/up/img/')) throw Error('Only a Tripo picture upload link is allowed.');
  const body = new Uint8Array(Buffer.from(String(data || ''), 'base64'));
  const jpg = body[0] === 0xff && body[1] === 0xd8, png = body[0] === 0x89 && body[1] === 0x50;
  if (!jpg && !png) throw Error('Only a JPEG or PNG picture can be sent.');
  if (body.length > PART) throw Error('The picture is over 2 MB.');
  const h = {}; for (const [k, v] of Object.entries(headers)) if (/^(content-type|if-none-match|x-amz-meta-owner-user-id)$/i.test(k)) h[k] = String(v);
  const r = await put(u, { method: 'PUT', headers: h, body, redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error('Tripo did not accept the picture (error ' + r.status + ').');
  return { sent: true, size: body.length };
}

const PUT = {
  name: 'put_tripo_image', title: 'Send a picture to a Tripo upload slot',
  description: 'Puts one JPEG or PNG (base64, up to 2 MB) into an upload slot from tripo_create_image_upload_grant, using its upload_url and required_headers. Uses no Tripo credits.',
  inputSchema: { type: 'object', properties: { upload_url: { type: 'string' }, headers: { type: 'object', additionalProperties: { type: 'string' } }, data: { type: 'string' } }, required: ['upload_url', 'data'] },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
};
const TOOL = {
  name: 'get_tripo_file_part', title: 'Get part of a generated file',
  description: 'Returns up to 2 MB of a file from a Tripo or ElevenLabs download link as base64, starting at offset. size is the full file size in bytes, or null if unknown. Read-only.',
  inputSchema: { type: 'object', properties: { url: { type: 'string' }, offset: { type: 'integer', minimum: 0 }, length: { type: 'integer', minimum: 1, maximum: PART } }, required: ['url'] },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
};
const json = (b, status = 200) => new Response(b === null ? null : JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function answer(m) {
  const ok = result => ({ jsonrpc: '2.0', id: m.id, result });
  if (m?.id === undefined) return null; // a notification
  if (m.method === 'initialize') return ok({ protocolVersion: ['2025-06-18', '2025-03-26', '2024-11-05'].includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'workplace-helper', version: '1.1.0' } });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: [TOOL, PUT] });
  const run = m.method === 'tools/call' && { [TOOL.name]: part, [PUT.name]: putImage }[m.params?.name];
  if (run) {
    try { return ok({ content: [{ type: 'text', text: JSON.stringify(await run(m.params.arguments || {})) }] }) }
    catch (e) { return ok({ isError: true, content: [{ type: 'text', text: e.name === 'TimeoutError' ? 'The other service took too long to answer.' : e.message }] }) }
  }
  return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Unknown method or tool' } };
}

// Runs as a Supabase Edge Function in the LC Store project (verify_jwt off: the fixed list of addresses above is what protects it).
export const handler = async req => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
  let m; try { m = await req.json() } catch { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Bad JSON' } }, 400) }
  if (Array.isArray(m)) { if (m.length > 5) return json({ error: 'Too many messages' }, 400); const a = (await Promise.all(m.map(answer))).filter(Boolean); return a.length ? json(a) : json(null, 202) }
  const a = await answer(m); return a ? json(a) : json(null, 202);
};
if (globalThis.Deno?.serve) Deno.serve(handler);
