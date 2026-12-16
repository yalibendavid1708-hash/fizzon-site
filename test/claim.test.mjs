import test from 'node:test';
import assert from 'node:assert/strict';
import { makeCode, checkCode, cleanName } from '../functions/_lib/claim.mjs';
import { onRequestPost } from '../functions/api/claim.js';

const S = 'test-secret-0123456789abcdef';
test('code round-trip and tamper detection', async () => {
  const c = await makeCode(S, { name: 'דני', balance: 10500, now: 1700000000000 });
  const r = await checkCode(S, c);
  assert.equal(r.name, 'דני'); assert.equal(r.balance, 10500); assert.equal(r.issuedAt, 1700000000000);
  assert.equal(await checkCode('other-secret-0123456789abcd', c), null);
  const [p, s] = c.split('.');
  const forged = Buffer.from(JSON.stringify({ n: 'x', b: 99999, t: 1 })).toString('base64url') + '.' + s;
  assert.equal(await checkCode(S, forged), null);
  assert.equal(await checkCode(S, 'garbage'), null);
});
test('name validation', () => {
  assert.equal(cleanName('<script>'), null); assert.equal(cleanName('a'), null); assert.equal(cleanName('Fizzon_1'), 'Fizzon_1');
});
const req = (b) => new Request('https://x/api/claim', { method: 'POST', body: JSON.stringify(b) });
test('claim endpoint rules', async () => {
  const env = { CLAIM_SECRET: S };
  assert.equal((await onRequestPost({ request: req({ name: 'דני', balance: 9999 }), env })).status, 400);
  assert.equal((await onRequestPost({ request: req({ name: 'דני', balance: 10000 }), env })).status, 200);
  assert.equal((await onRequestPost({ request: req({ name: 'דני', balance: 10000 }), env: {} })).status, 503);
});

import worker, { rateLimited } from '../src/worker.js';
test('rate limiter blocks after limit', () => {
  const now = Date.now();
  let blocked = 0;
  for (let i = 0; i < 8; i++) if (rateLimited('t|x', 6, now + i)) blocked++;
  assert.equal(blocked, 2);
});
test('claim rejects cross-origin and sets hardening headers', async () => {
  const env = { CLAIM_SECRET: S, ASSETS: { fetch: async () => new Response('ok') } };
  const ctx = { waitUntil() {} };
  const bad = new Request('https://site.test/api/claim', { method: 'POST', headers: { Origin: 'https://evil.test', 'CF-Connecting-IP': '1.1.1.1' }, body: '{}' });
  assert.equal((await worker.fetch(bad, env, ctx)).status, 403);
  const good = new Request('https://site.test/api/claim', { method: 'POST', headers: { Origin: 'https://site.test', 'CF-Connecting-IP': '2.2.2.2' }, body: JSON.stringify({ name: 'דני', balance: 10000 }) });
  const r = await worker.fetch(good, env, ctx);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  assert.equal((await worker.fetch(new Request('https://site.test/api/claim'), env, ctx)).status, 405);
  assert.equal((await worker.fetch(new Request('https://site.test/x', { method: 'POST' }), env, ctx)).status, 405);
});
