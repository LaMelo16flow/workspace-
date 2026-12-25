// Sends one notification to the owner's device (Web Push: RFC 8291 and 8292). The address and keys are in the secret AGENT_PUSH, saved by My workplace.
import { createECDH, createPrivateKey, hkdfSync, randomBytes, createCipheriv, sign } from 'node:crypto';
const un = t => Buffer.from(t, 'base64url');
export function seal(text, sub, salt = randomBytes(16)) {
  const e = createECDH('prime256v1'), pub = e.generateKeys(), to = un(sub.keys.p256dh), shared = e.computeSecret(to);
  const ikm = Buffer.from(hkdfSync('sha256', shared, un(sub.keys.auth), Buffer.concat([Buffer.from('WebPush: info\0'), to, pub]), 32)), key = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: aes128gcm\0', 16)), nonce = Buffer.from(hkdfSync('sha256', ikm, salt, 'Content-Encoding: nonce\0', 12));
  const c = createCipheriv('aes-128-gcm', key, nonce), size = Buffer.alloc(4); size.writeUInt32BE(4096);
  return Buffer.concat([salt, size, Buffer.from([pub.length]), pub, c.update(Buffer.concat([Buffer.from(text), Buffer.from([2])])), c.final(), c.getAuthTag()]);
}
export async function push(secret, message) {
  const s = JSON.parse(secret), u = new URL(s.sub.endpoint); if (u.protocol !== 'https:') throw Error('not a secure address');
  const e = o => Buffer.from(JSON.stringify(o)).toString('base64url'), h = e({ typ: 'JWT', alg: 'ES256' }) + '.' + e({ aud: u.origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://github.com/LaMelo16flow/workspace-' });
  const jwt = h + '.' + sign('sha256', Buffer.from(h), { key: createPrivateKey({ key: s.key, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }).toString('base64url');
  const r = await fetch(u, { method: 'POST', headers: { authorization: `vapid t=${jwt}, k=${s.pub}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '86400', urgency: 'high' }, body: seal(JSON.stringify(message), s.sub), signal: AbortSignal.timeout(20000) });
  return r.status;
}
