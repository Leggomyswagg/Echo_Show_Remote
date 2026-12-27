const { test } = require('node:test');
const assert = require('node:assert/strict');
const loadTs = require('./load-ts');

test('demo device accepts remote, media, and Alexa commands', () => {
  const { demoDevice } = loadTs('src/utils/demoDevice.ts');
  demoDevice.reset();
  assert.equal(demoDevice.sendCommand('home').success, true);
  assert.equal(demoDevice.sendCommand('volume_up').success, true);
  assert.equal(demoDevice.getState().volume, 52);
  assert.equal(demoDevice.sendCommand('play').success, true);
  assert.equal(demoDevice.getState().playing, true);
  assert.equal(demoDevice.sendCommand('alexa_text', { text: 'Play music' }).success, true);
  assert.equal(demoDevice.getState().lastAlexaText, 'Play music');
  assert.equal(demoDevice.sendCommand('netflix').success, true);
  assert.equal(demoDevice.getState().screen, 'Netflix');
});

test('demo EchoControlClient reports ready and executes commands without a relay', async () => {
  const { EchoControlClient } = loadTs('src/utils/echoControl.ts');
  const client = new EchoControlClient({ mode: 'demo' });
  assert.equal(await client.ping(), true);
  const result = await client.sendCommand('mute');
  assert.equal(result.success, true);
});
