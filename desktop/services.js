// Signs in to the AI services (OAuth with PKCE, in the person's own browser) and calls their MCP tools.
// No key or password is in this code: each person signs in once, and the sign-in is kept encrypted on their PC.
const http = require('http'), crypto = require('crypto'), fs = require('fs');

const SERVICES = {
  tripo: { name: 'Tripo', url: 'https://msapi.tripo3d.ai/mcp', scope: 'asset:read asset:download asset:upload asset:create task:read offline_access',
    tools: ['tripo_text_to_model', 'tripo_image_to_model', 'tripo_create_image_upload_grant', 'tripo_get_model_task', 'tripo_get_model_task_progress', 'tripo_get_model_task_by_idempotency_key', 'tripo_export_model', 'tripo_get_model_export', 'tripo_list_model_assets'] },
  huggingface: { name: 'Hugging Face', url: 'https://huggingface.co/mcp?login', scope: 'openid profile read-mcp', tools: ['dynamic_space'], spaces: ['mcp-tools/Qwen-Image-Fast'] },
  // ElevenLabs has no automatic app registration: the public page in clientId describes this app and lists the ports it may answer on.
  elevenlabs: { name: 'ElevenLabs', url: 'https://api.elevenlabs.io/v1/mcp', scope: 'flows image_video_generation text_to_speech voice_generation user_read', clientId: 'https://lamelodev-my-workplace.static.hf.space/oauth-client.json', ports: [47821, 47822, 47823],
    tools: ['account_get_usage', 'creative_generate_image', 'creative_generate_speech', 'creative_generate_in_flow', 'creative_get_flow_run_status', 'creative_list_voices'] },
};
// Free AI: OpenRouter lists many free models behind one sign-in. Only models that cost nothing are ever used.
SERVICES.openrouter = { name: 'Free AI (OpenRouter)', url: 'https://openrouter.ai', key: true, tools: [] };
const BEST = [/glm/, /intellect/, /nemotron.*ultra/, /flint/, /nemotron.*super/, /deepseek|qwen|kimi|gpt-oss|llama/, /gemma.*31b/, /gemma/], WEAK = /toolcall|lfm|nano|lightning|guard|-[1-4](\.\d)?b/;
const rank = id => WEAK.test(id) ? 99 : (BEST.findIndex(x => x.test(id)) + 1 || 50);
const fail = (code, message) => Object.assign(Error(message), { code });
const b64 = b => Buffer.from(b).toString('base64url');

module.exports = function ({ file, safeStorage, openExternal, version, fetch: get = fetch, services = SERVICES }) {
  let saved = {};
  try { saved = JSON.parse(safeStorage.decryptString(fs.readFileSync(file))) } catch {}
  const save = () => { if (!safeStorage.isEncryptionAvailable()) return; fs.writeFileSync(file, safeStorage.encryptString(JSON.stringify(saved)), { mode: 0o600 }) };
  const sessions = {}, refreshing = {}; let pending = null;
  const secure = (u, what) => { const x = new URL(u); if (x.protocol !== 'https:' && x.hostname !== '127.0.0.1') throw fail('bad_request', what + ' is not a secure address.'); return u };
  const json = async (u, o) => { const r = await get(secure(u, 'A sign-in address'), { signal: AbortSignal.timeout(20000), ...o }), t = await r.text(); let d; try { d = JSON.parse(t) } catch {} return { ok: r.ok && !!d, status: r.status, d: d || {} } };

  async function discover(s) {
    const r = await get(s.url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' }, body: '{"jsonrpc":"2.0","id":1,"method":"ping"}', signal: AbortSignal.timeout(20000) });
    const meta = r.headers.get('www-authenticate')?.match(/resource_metadata="([^"]+)"/)?.[1]; if (!meta) throw fail('upstream_error', s.name + ' did not offer a sign-in.');
    const prm = (await json(meta)).d, as = new URL(prm.authorization_servers[0]), tail = as.pathname.replace(/\/$/, '');
    for (const w of ['oauth-authorization-server', 'openid-configuration']) { const a = await json(`${as.origin}/.well-known/${w}${tail}`); if (a.ok) return { resource: prm.resource, as: a.d } }
    throw fail('upstream_error', s.name + ' sign-in is not available right now.');
  }
  async function token(as, client, body) {
    const p = new URLSearchParams({ ...body, client_id: client.id }); if (client.secret) p.set('client_secret', client.secret);
    const r = await json(as.token_endpoint, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json' }, body: p });
    if (!r.ok || !r.d.access_token) throw fail(r.status >= 400 && r.status < 500 ? 'needs_reauth' : 'upstream_error', 'The sign-in was not accepted.');
    return { access: r.d.access_token, refresh: r.d.refresh_token || body.refresh_token, until: Date.now() + (r.d.expires_in || 3600) * 1000 };
  }

  function answer(srv, redirect, state) {
    return new Promise((ok, no) => {
      const t = setTimeout(() => no(fail('cancelled', 'The sign-in took too long. Try again.')), 300000);
      pending = e => { clearTimeout(t); no(e) };
      srv.on('request', (q, a) => {
        const u = new URL(q.url, redirect); if (u.pathname !== '/callback') { a.writeHead(404).end(); return }
        const good = u.searchParams.get('state') === state, code = u.searchParams.get('code');
        a.writeHead(200, { 'content-type': 'text/html; charset=utf-8', connection: 'close' }).end(`<!DOCTYPE html><meta name="viewport" content="width=device-width"><title>My workplace</title><body style="font:20px system-ui;padding:40px">${good && code ? 'Connected. You can close this tab and go back to My workplace.' : 'The sign-in did not finish. Go back to My workplace and try again.'}`);
        if (!good) return; // not an answer to our own request
        clearTimeout(t); code ? ok(code) : no(fail('cancelled', 'The sign-in was not approved.'));
      });
    });
  }
  async function connect(id) {
    const s = services[id]; if (!s) throw fail('bad_request', 'Unknown service.');
    pending?.(fail('cancelled', 'Another sign-in was started.'));
    if (s.key) return connectKey(id, s);
    const { resource, as } = await discover(s), state = b64(crypto.randomBytes(24)), verifier = b64(crypto.randomBytes(48));
    const srv = http.createServer(), listen = port => new Promise((ok, no) => srv.once('error', no).listen(port, '127.0.0.1', () => { srv.off('error', no); ok() }));
    for (const port of s.ports || [0]) try { await listen(port); break } catch (e) { if (port === (s.ports || [0]).at(-1)) throw fail('upstream_error', 'The sign-in could not start. Restart the PC and try again.') }
    const redirect = `http://127.0.0.1:${srv.address().port}/callback`;
    try {
      let client;
      if (as.registration_endpoint) {
        const auth = (as.token_endpoint_auth_methods_supported || []).includes('none') ? 'none' : 'client_secret_post';
        const r = await json(as.registration_endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'My workplace', redirect_uris: [redirect], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: auth, scope: s.scope }) });
        if (!r.d.client_id) throw fail('upstream_error', s.name + ' did not accept this app.');
        client = { id: r.d.client_id, secret: auth === 'none' ? '' : r.d.client_secret };
      } else if (s.clientId) client = { id: s.clientId };
      else throw fail('unavailable', s.name + ' sign-in is not set up for this app yet.');
      const wait = answer(srv, redirect, state);
      wait.catch(() => {});
      const a = new URL(secure(as.authorization_endpoint, 'The sign-in page'));
      for (const [k, v] of Object.entries({ response_type: 'code', client_id: client.id, redirect_uri: redirect, scope: s.scope, state, code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', resource })) a.searchParams.set(k, v);
      await openExternal(a.href);
      const tok = await token(as, client, { grant_type: 'authorization_code', code: await wait, redirect_uri: redirect, code_verifier: verifier, resource });
      saved[id] = { client, resource, token_endpoint: as.token_endpoint, ...tok }; delete sessions[id]; save();
    } finally { pending = null; srv.close(); srv.closeAllConnections?.() }
    return status();
  }
  async function connectKey(id, s) {
    const state = b64(crypto.randomBytes(24)), verifier = b64(crypto.randomBytes(48)), srv = http.createServer();
    await new Promise((ok, no) => srv.once('error', no).listen(0, '127.0.0.1', ok));
    const redirect = `http://localhost:${srv.address().port}/callback`;
    try {
      const wait = answer(srv, redirect, state); wait.catch(() => {});
      const a = new URL(s.url + '/auth');
      for (const [k, v] of Object.entries({ callback_url: redirect, code_challenge: b64(crypto.createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', key_label: 'My workplace', state })) a.searchParams.set(k, v);
      await openExternal(a.href);
      const r = await json(s.url + '/api/v1/auth/keys', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: await wait, code_verifier: verifier, code_challenge_method: 'S256' }) });
      if (!r.ok || !r.d.key) throw fail('needs_reauth', 'The sign-in was not accepted.');
      saved[id] = { key: r.d.key }; save();
    } finally { pending = null; srv.close(); srv.closeAllConnections?.() }
    return status();
  }
  let free = [], freeAt = 0; const resting = {};
  // Tries the free AIs one after another until one answers. An AI that is busy rests for a few minutes.
  async function ai({ messages, tools, images }) {
    const s = services.openrouter, c = saved.openrouter; if (!c) throw fail('server_not_connected', s.name);
    if (Date.now() - freeAt > 3600000 || !free.length) {
      const r = await json(s.url + '/api/v1/models').catch(() => ({})); const l = (r.d?.data || []).filter(m => m.id.endsWith(':free') && !+m.pricing?.prompt && !+m.pricing?.completion && !m.id.startsWith('~'));
      if (l.length) { free = l; freeAt = Date.now() } else if (!free.length) throw fail('upstream_error', 'The free AIs could not be reached. Check your internet.');
    }
    const fits = free.filter(m => (!tools?.length || m.supported_parameters?.includes('tools')) && (!images || m.architecture?.input_modalities?.includes('image'))).sort((a, b) => rank(a.id) - rank(b.id));
    const order = [...fits.filter(m => !(resting[m.id] > Date.now())), ...fits.filter(m => resting[m.id] > Date.now())].slice(0, 8), tried = [], end = Date.now() + 240000;
    for (const m of order) {
      if (Date.now() > end) break;
      let r, d; try { r = await get(s.url + '/api/v1/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.key, 'x-title': 'My workplace' }, body: JSON.stringify({ model: m.id, messages, ...(tools?.length ? { tools } : {}), max_tokens: 4000 }), signal: AbortSignal.timeout(75000) }); d = await r.json() } catch { d = null }
      const a = d?.choices?.[0]?.message;
      if (r?.ok && a && (a.content || a.tool_calls?.length)) return { message: { role: 'assistant', content: a.content || '', ...(a.tool_calls?.length ? { tool_calls: a.tool_calls } : {}) }, model: m.name || m.id, cut: d.choices[0].finish_reason === 'length', tried };
      if (r?.status === 401) { delete saved.openrouter; save(); throw fail('needs_reauth', s.name) }
      if (r?.status === 429 && /per-day|daily/i.test(JSON.stringify(d || ''))) throw fail('free_used', 'The free AI limit for today is used up.');
      resting[m.id] = Date.now() + 300000; tried.push(m.id);
    }
    throw fail('free_busy', 'All free AIs are busy right now.');
  }
  async function access(id, force) {
    const c = saved[id], s = services[id]; if (!c) throw fail('server_not_connected', s.name);
    if (!force && c.until - Date.now() > 60000) return c.access;
    if (!c.refresh) throw fail('needs_reauth', s.name);
    return refreshing[id] ??= token(c, c.client, { grant_type: 'refresh_token', refresh_token: c.refresh, resource: c.resource })
      .then(t => { Object.assign(c, t); save(); return t.access }, e => { if (e.code === 'needs_reauth') { delete saved[id]; save() } throw e }).finally(() => delete refreshing[id]);
  }
  async function rpc(id, method, params, note, retried) {
    const s = services[id], h = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', authorization: 'Bearer ' + await access(id, retried) };
    if (sessions[id]) { if (sessions[id].id) h['mcp-session-id'] = sessions[id].id; h['mcp-protocol-version'] = sessions[id].v }
    const n = crypto.randomUUID(); let r;
    try { r = await get(s.url, { method: 'POST', headers: h, body: JSON.stringify({ jsonrpc: '2.0', ...(note ? {} : { id: n }), method, params }), signal: AbortSignal.timeout(240000) }) }
    catch { throw fail('upstream_error', s.name + ' could not be reached.') }
    if (r.status === 401 && !retried) return rpc(id, method, params, note, true);
    if (r.status === 401) throw fail('needs_reauth', s.name);
    if (r.status === 404 && sessions[id]) { delete sessions[id]; throw fail('session_lost', s.name) }
    if (r.status === 429) throw fail('rate_limited', s.name + ' is busy. Try again in a minute.');
    if (!r.ok) throw fail('upstream_error', `${s.name} answered with error ${r.status}.`);
    if (note) { r.body?.cancel?.(); return }
    const text = await r.text(), all = /event-stream/.test(r.headers.get('content-type') || '') ? text.split(/\r?\n\r?\n/).map(e => e.split(/\r?\n/).filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')).filter(Boolean) : [text];
    for (const t of all) { let m; try { m = JSON.parse(t) } catch { continue } for (const x of [].concat(m)) if (x.id === n) { if (x.error) throw fail('tool_error', x.error.message); return { result: x.result, session: r.headers.get('mcp-session-id') } } }
    throw fail('upstream_error', s.name + ' gave no answer.');
  }
  async function call(id, tool, args) {
    const s = services[id]; if (!s || !s.tools.includes(tool)) throw fail('not_in_manifest', 'This app does not use that tool.');
    if (s.spaces && (args?.operation !== 'invoke' || !s.spaces.includes(args.space_name))) throw fail('not_in_manifest', 'This app does not use that Space.');
    for (let i = 0; ; i++) {
      if (!sessions[id]) { const r = await rpc(id, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'My workplace', version } }); sessions[id] = { id: r.session, v: r.result.protocolVersion }; await rpc(id, 'notifications/initialized', {}, true) }
      let r; try { r = (await rpc(id, 'tools/call', { name: tool, arguments: args || {} })).result } catch (e) { if (e.code === 'session_lost' && !i) continue; throw e.code === 'session_lost' ? fail('upstream_error', e.message) : e }
      const text = (r.content || []).filter(c => c.type === 'text').map(c => c.text);
      if (r.isError) throw fail('tool_error', text.join(' ').slice(0, 600) || 'no reason given');
      let payload = r.structuredContent; if (payload === undefined) try { payload = JSON.parse(text[0]) } catch { payload = text.join('\n') }
      return { payload, text: text.join('\n'), images: (r.content || []).filter(c => c.type === 'image').map(c => ({ type: c.mimeType, data: c.data })) };
    }
  }
  const status = () => Object.entries(services).map(([id, s]) => ({ id, name: s.name, connected: !!saved[id], ready: true }));
  const disconnect = id => { delete saved[id]; delete sessions[id]; save(); return status() };
  return { connect, disconnect, call, status, ai };
};
module.exports.SERVICES = SERVICES;
