const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForHealth(port, token, child, stderr) {
  for (let i = 0; i < 30; i++) {
    if (child.exitCode !== null) {
      throw new Error(`demo relay exited before becoming ready: ${stderr.join('')}`);
    }
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) return res;
    } catch { /* retry */ }
    await wait(100);
  }
  throw new Error(`demo relay did not become ready: ${stderr.join('')}`);
}

test('demo relay authenticates callers and executes media commands', async () => {
  const port = 18080;
  const token = 'demo-test-token';
  const stderr = [];
  const child = spawn(process.execPath, [path.join(__dirname, '../relay/demo-server.js')], {
    env: { ...process.env, PORT: String(port), RELAY_TOKEN: token },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  child.stderr.on('data', chunk => stderr.push(String(chunk)));

  try {
    const health = await waitForHealth(port, token, child, stderr);
    const unauthorized = await fetch(`http://127.0.0.1:${port}/health`);
    assert.equal(unauthorized.status, 401);
    const healthBody = await health.json();
    assert.equal(healthBody.ready, true);
    assert.equal(healthBody.demo, true);

    const command = await fetch(`http://127.0.0.1:${port}/command`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ command: 'volume_up' }),
    });
    const body = await command.json();
    assert.equal(command.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.state.volume, 52);
  } finally {
    child.kill('SIGTERM');
  }
});
