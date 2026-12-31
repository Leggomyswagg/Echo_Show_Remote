const crypto = require('crypto');
const http = require('http');

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || '127.0.0.1';
const RELAY_TOKEN = process.env.RELAY_TOKEN || crypto.randomBytes(24).toString('hex');
const VOLUME_STEP = 10;
const MAX_BODY_BYTES = 32 * 1024;

const SUPPORTED_COMMANDS = new Set([
  'power', 'home', 'back', 'menu', 'settings',
  'up', 'down', 'left', 'right', 'select',
  'volume_up', 'volume_down', 'set_volume', 'mute',
  'play_pause', 'play', 'pause', 'rewind', 'fast_forward', 'next', 'previous', 'stop',
  'brightness_up', 'brightness_down', 'microphone', 'camera', 'do_not_disturb', 'rotate',
  'alexa_text', 'speak',
  'netflix', 'prime_video', 'hulu', 'disney_plus',
  'spotify', 'amazon_music', 'youtube', 'twitch',
  'smart_home', 'shopping', 'calendar', 'communication',
]);

const device = {
  id: 'DEMO-ECHO-SHOW-10',
  name: 'Demo Echo Show 10',
  type: 'A3S5BH2HU6VAYF',
  family: 'ECHO',
  online: true,
};

const state = {
  volume: 42,
  muted: false,
  playing: false,
  dnd: false,
  screen: 'Home',
  lastCommand: null,
  lastAlexaText: null,
};

function send(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': process.env.APP_ORIGIN || 'http://127.0.0.1:8081',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Relay-Token',
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function authorized(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.headers['x-relay-token'];
  if (!token || !RELAY_TOKEN) return false;
  const left = Buffer.from(String(token));
  const right = Buffer.from(RELAY_TOKEN);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function applyCommand(command, payload = {}) {
  state.lastCommand = command;
  switch (command) {
    case 'volume_up':
      state.muted = false;
      state.volume = Math.min(100, state.volume + VOLUME_STEP);
      return `Volume ${state.volume}%`;
    case 'volume_down':
      state.volume = Math.max(0, state.volume - VOLUME_STEP);
      return `Volume ${state.volume}%`;
    case 'set_volume': {
      const level = Number(payload.level);
      if (!Number.isFinite(level) || level < 0 || level > 100) throw new Error('level must be between 0 and 100');
      state.volume = Math.round(level);
      state.muted = state.volume === 0;
      return `Volume ${state.volume}%`;
    }
    case 'mute':
      state.muted = !state.muted;
      return state.muted ? 'Muted' : `Unmuted at ${state.volume}%`;
    case 'play_pause':
      state.playing = !state.playing;
      return state.playing ? 'Playing' : 'Paused';
    case 'play':
      state.playing = true;
      return 'Playing';
    case 'pause':
    case 'stop':
    case 'power':
      state.playing = false;
      return command === 'power' ? 'Stopped' : 'Paused';
    case 'next':
    case 'previous':
    case 'rewind':
    case 'fast_forward':
      state.playing = true;
      return `Playback ${command}`;
    case 'do_not_disturb':
      state.dnd = payload.enabled === undefined ? !state.dnd : Boolean(payload.enabled);
      return state.dnd ? 'Do Not Disturb on' : 'Do Not Disturb off';
    case 'alexa_text': {
      const text = String(payload.text || '').trim();
      if (!text) throw new Error('text is required');
      state.lastAlexaText = text;
      return `Alexa heard: ${text}`;
    }
    case 'speak': {
      const text = String(payload.text || '').trim();
      if (!text) throw new Error('text is required');
      return `Echo speaking: ${text}`;
    }
    case 'home':
    case 'back':
      state.screen = 'Home';
      return 'Home';
    default:
      state.screen = command;
      return `Demo command ${command}`;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(new Error('payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(new Error('invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function handle(req, res) {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': process.env.APP_ORIGIN || 'http://127.0.0.1:8081',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Relay-Token',
    });
    return res.end();
  }

  const url = new URL(req.url || '/', 'http://127.0.0.1');

  if (req.method === 'GET' && url.pathname === '/ping') {
    return send(res, 200, { ok: true, service: 'echo-show-remote-demo-relay', ready: true, demo: true });
  }

  if (['/health', '/devices', '/command', '/state'].includes(url.pathname) && !authorized(req)) {
    return send(res, 401, { error: 'Unauthorized' });
  }

  if (req.method === 'GET' && url.pathname === '/health') {
    return send(res, 200, {
      ok: true,
      ready: true,
      demo: true,
      authenticated: Boolean(RELAY_TOKEN),
      device,
      state,
    });
  }

  if (req.method === 'GET' && url.pathname === '/devices') {
    return send(res, 200, { devices: [device] });
  }

  if (req.method === 'GET' && url.pathname === '/state') {
    return send(res, 200, { device, state });
  }

  if (req.method === 'POST' && url.pathname === '/command') {
    let body;
    try {
      body = await readJson(req);
    } catch (error) {
      return send(res, 400, { error: error instanceof Error ? error.message : 'invalid JSON' });
    }
    const { command, payload = {}, text } = body || {};
    if (!command || typeof command !== 'string') return send(res, 400, { error: 'command is required' });
    if (!SUPPORTED_COMMANDS.has(command)) {
      return send(res, 400, { error: `Unsupported command: ${command}`, supportedCommands: [...SUPPORTED_COMMANDS] });
    }
    try {
      const message = applyCommand(command, { ...payload, ...(text !== undefined ? { text } : {}) });
      return send(res, 200, { ok: true, command, message, demo: true, device, state });
    } catch (error) {
      return send(res, 400, { error: error instanceof Error ? error.message : 'Demo command failed' });
    }
  }

  return send(res, 404, { error: 'Not found' });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch(() => send(res, 500, { error: 'Demo relay error' }));
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`[demo-relay] listening on http://${HOST}:${PORT}`);
    console.log(`[demo-relay] token: ${RELAY_TOKEN}`);
  });
}

module.exports = { server, state, device };
