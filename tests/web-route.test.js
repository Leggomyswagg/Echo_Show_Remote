const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts');

const { getWebRoute, routePath } = loadTs('src/utils/webRoute.ts');

test('web routes separate the website, app, and widget', () => {
  assert.equal(getWebRoute('/'), 'site');
  assert.equal(getWebRoute('/index.html'), 'site');
  assert.equal(getWebRoute('/app'), 'app');
  assert.equal(getWebRoute('/app/'), 'app');
  assert.equal(getWebRoute('/widget'), 'widget');
  assert.equal(getWebRoute('/widget/'), 'widget');
  assert.equal(routePath('site'), '/');
  assert.equal(routePath('app'), '/app');
  assert.equal(routePath('widget'), '/widget');
});
