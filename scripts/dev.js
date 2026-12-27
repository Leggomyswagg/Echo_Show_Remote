const { spawn } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const children = [];

function run(command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
    shell: process.platform === 'win32',
  });
  children.push(child);
  child.on('exit', code => {
    if (code && code !== 0) process.exitCode = code;
  });
  return child;
}

function shutdown() {
  for (const child of children) {
    if (!child.killed) child.kill('SIGTERM');
  }
}

process.on('SIGINT', () => { shutdown(); process.exit(0); });
process.on('SIGTERM', () => { shutdown(); process.exit(0); });

run(process.execPath, [path.join(root, 'relay', 'demo-server.js')], {
  PORT: process.env.RELAY_PORT || '8080',
  RELAY_TOKEN: process.env.RELAY_TOKEN || 'demo-token',
  NODE_PATH: path.join(root, 'relay', 'node_modules'),
});

run(process.platform === 'win32' ? 'npx.cmd' : 'npx', [
  'expo', 'start', '--web', '--port', process.env.PORT || '8081',
], {
  EXPO_PLATFORM: 'web',
});
