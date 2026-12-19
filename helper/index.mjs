// A tiny MCP server with one read-only tool. It passes along pieces of files from Tripo's own
// addresses, because the workplace page cannot load other websites. It keeps nothing.
import { Buffer } from 'node:buffer';

const PART = 2 * 1024 * 1024, MAX = 100 * 1024 * 1024;
const HOSTS = ['tripo3d.ai', 'tripo3d.com'];

export function allowed(raw) {
  let u;
  try { u = new URL(raw) } catch { throw Error('That is not a web address.') }
  const h = u.hostname.toLowerCase();
  if (u.protocol !== 'https:' || u.port || u.username || u.password || !HOSTS.some(d => h === d || h.endsWith('.' + d)))
    throw Error('Only https addresses on Tripo are allowed. Got: ' + h);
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
  if (!r.ok) throw Error(r.status === 403 || r.status === 404 ? 'Tripo says this link has expired or does not exist. Ask for a new one.' : 'Tripo answered with error ' + r.status + '.');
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

const TOOL = {
  name: 'get_tripo_file_part', title: 'Get part of a Tripo file',
  description: 'Returns up to 2 MB of a file from a Tripo (tripo3d.ai or tripo3d.com) download link as base64, starting at offset. size is the full file size in bytes, or null if unknown. Read-only.',
  inputSchema: { type: 'object', properties: { url: { type: 'string' }, offset: { type: 'integer', minimum: 0 }, length: { type: 'integer', minimum: 1, maximum: PART } }, required: ['url'] },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
};
const json = (b, status = 200) => new Response(b === null ? null : JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function answer(m) {
  const ok = result => ({ jsonrpc: '2.0', id: m.id, result });
  if (m?.id === undefined) return null; // a notification
  if (m.method === 'initialize') return ok({ protocolVersion: ['2025-06-18', '2025-03-26', '2024-11-05'].includes(m.params?.protocolVersion) ? m.params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'workplace-helper', version: '1.0.0' } });
  if (m.method === 'ping') return ok({});
  if (m.method === 'tools/list') return ok({ tools: [TOOL] });
  if (m.method === 'tools/call' && m.params?.name === TOOL.name) {
    try { return ok({ content: [{ type: 'text', text: JSON.stringify(await part(m.params.arguments || {})) }] }) }
    catch (e) { return ok({ isError: true, content: [{ type: 'text', text: e.name === 'TimeoutError' ? 'Tripo took too long to answer.' : e.message }] }) }
  }
  return { jsonrpc: '2.0', id: m.id, error: { code: -32601, message: 'Unknown method or tool' } };
}

// Runs as a Supabase Edge Function in the LC Store project (verify_jwt off: the Tripo-only rule above is what protects it).
export const handler = async req => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);
  let m; try { m = await req.json() } catch { return json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Bad JSON' } }, 400) }
  if (Array.isArray(m)) { if (m.length > 5) return json({ error: 'Too many messages' }, 400); const a = (await Promise.all(m.map(answer))).filter(Boolean); return a.length ? json(a) : json(null, 202) }
  const a = await answer(m); return a ? json(a) : json(null, 202);
};
if (globalThis.Deno?.serve) Deno.serve(handler);
