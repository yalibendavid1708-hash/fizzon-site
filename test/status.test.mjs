import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChannel, getStatus, _reset } from '../functions/_lib/status.mjs';

test('offline hides stream data', () => {
  assert.deepEqual(normalizeChannel({ stream_title: 't', stream: { is_live: false } }), { online: false, viewers: null, title: '', category: '', thumbnail: null, startedAt: null });
});
test('online maps fields', () => {
  const o = normalizeChannel({ stream_title: 'hi', category: { name: 'EA FC' }, stream: { is_live: true, viewer_count: 12, thumbnail: 'https://a/b.jpg', start_time: '2026-12-06T08:00:00Z' } });
  assert.equal(o.online, true); assert.equal(o.viewers, 12); assert.equal(o.category, 'EA FC'); assert.equal(o.thumbnail, 'https://a/b.jpg'); assert.equal(o.startedAt, '2026-12-06T08:00:00.000Z');
});
test('non-https thumbnail is dropped', () => {
  assert.equal(normalizeChannel({ stream: { is_live: true, viewer_count: 1, thumbnail: 'javascript:x' } }).thumbnail, null);
});
test('getStatus: token + channel call, secret never in output', async () => {
  _reset();
  const calls = [];
  const fetchFn = async (url, init) => {
    calls.push(url);
    if (String(url).includes('/oauth/token')) return new Response(JSON.stringify({ access_token: 'T', expires_in: 3600 }));
    assert.equal(init.headers.Authorization, 'Bearer T');
    return new Response(JSON.stringify({ data: [{ slug: 'fizzon', stream_title: 'x', category: { name: 'c' }, stream: { is_live: true, viewer_count: 5, start_time: '2026-12-06T08:00:00Z' } }] }));
  };
  const r = await getStatus({ env: { KICK_CLIENT_ID: 'id', KICK_CLIENT_SECRET: 'SECRET' }, fetchFn });
  assert.equal(r.online, true); assert.ok(!JSON.stringify(r).includes('SECRET'));
  assert.ok(calls[1].endsWith('slug=fizzon'));
});
test('missing credentials -> error', async () => {
  _reset();
  await assert.rejects(getStatus({ env: {}, fetchFn: async () => new Response('{}') }), /missing KICK_CLIENT_ID/);
});
