const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts');

function response() {
  return {
    headers: {},
    code: 0,
    data: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.code = code; return this; },
    json(data) { this.data = data; return this; },
    end() { return this; },
  };
}

function createRedis(initial = []) {
  const store = new Map([['echo_remote:promotions', initial]]);
  return {
    store,
    async get(key) { return store.has(key) ? store.get(key) : null; },
    async set(key, value, options) {
      if (options?.nx && store.has(key)) return null;
      store.set(key, value);
      return 'OK';
    },
    async del(key) { store.delete(key); },
    async incr(key) {
      const next = Number(store.get(key) || 0) + 1;
      store.set(key, next);
      return next;
    },
    async expire() { return 1; },
  };
}

const promo = {
  id: 'promo_1',
  code: 'LAUNCH',
  type: 'free_premium',
  value: 0,
  maxUses: 1,
  usedCount: 0,
  expiresAt: null,
  active: true,
  note: '',
  createdAt: '2026-01-01T00:00:00.000Z',
};

test('promo redemption requires an app client id and does not burn a code twice for the same client', async () => {
  const redis = createRedis([promo]);
  const handler = loadTs('api/validate-promo.ts', {
    mocks: { './lib/redis': { redis } },
  }).default;

  const missing = response();
  await handler({ method: 'POST', headers: { host: 'echo.test' }, body: { code: 'LAUNCH' } }, missing);
  assert.equal(missing.code, 400);
  assert.equal(redis.store.get('echo_remote:promotions')[0].usedCount, 0);

  const first = response();
  await handler({
    method: 'POST',
    headers: { host: 'echo.test', 'x-echo-client': 'client_abc12345' },
    body: { code: 'LAUNCH' },
  }, first);
  assert.equal(first.code, 200);
  assert.equal(first.data.valid, true);
  assert.equal(first.data.type, undefined);
  assert.equal(redis.store.get('echo_remote:promotions')[0].usedCount, 1);

  const again = response();
  await handler({
    method: 'POST',
    headers: { host: 'echo.test', 'x-echo-client': 'client_abc12345' },
    body: { code: 'LAUNCH' },
  }, again);
  assert.equal(again.data.valid, true);
  assert.equal(redis.store.get('echo_remote:promotions')[0].usedCount, 1);

  const other = response();
  await handler({
    method: 'POST',
    headers: { host: 'echo.test', 'x-echo-client': 'client_other999' },
    body: { code: 'LAUNCH' },
  }, other);
  assert.equal(other.data.valid, false);
  assert.equal(other.data.error, 'Invalid code');
});

test('promo endpoint rejects cross-origin browser calls', async () => {
  const redis = createRedis([promo]);
  const handler = loadTs('api/validate-promo.ts', {
    mocks: { './lib/redis': { redis } },
  }).default;
  const res = response();
  await handler({
    method: 'POST',
    headers: {
      host: 'echo.test',
      origin: 'https://evil.test',
      'x-echo-client': 'client_abc12345',
    },
    body: { code: 'LAUNCH' },
  }, res);
  assert.equal(res.code, 403);
  assert.equal(redis.store.get('echo_remote:promotions')[0].usedCount, 0);
});
