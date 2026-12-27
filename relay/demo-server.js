const express = require('express');

const app = express();
app.use(express.json({ limit: '32kb' }));
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', process.env.APP_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Relay-Token');
  if (req.method === 'OPTIONS') return res.status(204).end();
  return next();
});

const PORT = Number(process.env.PORT || 8080);
const RELAY_TOKEN = process.env.RELAY_TOKEN || 'demo-token';
const VOLUME_STEP = 10;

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

function authorized(req) {
  if (!RELAY_TOKEN) return true;
  const header = req.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : req.get('x-relay-token');
  return token === RELAY_TOKEN;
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

app.get('/ping', (_req, res) => res.json({ ok: true, service: 'echo-show-remote-demo-relay', ready: true, demo: true }));

app.use(['/health', '/devices', '/command', '/state'], (req, res, next) => (
  authorized(req) ? next() : res.status(401).json({ error: 'Unauthorized' })
));

app.get('/health', (_req, res) => res.json({
  ok: true,
  ready: true,
  demo: true,
  authenticated: Boolean(RELAY_TOKEN),
  device,
  state,
}));

app.get('/devices', (_req, res) => res.json({ devices: [device] }));
app.get('/state', (_req, res) => res.json({ device, state }));

app.post('/command', (req, res) => {
  const { command, payload = {}, text } = req.body || {};
  if (!command || typeof command !== 'string') return res.status(400).json({ error: 'command is required' });
  if (!SUPPORTED_COMMANDS.has(command)) {
    return res.status(400).json({ error: `Unsupported command: ${command}`, supportedCommands: [...SUPPORTED_COMMANDS] });
  }
  try {
    const message = applyCommand(command, { ...payload, ...(text !== undefined ? { text } : {}) });
    return res.json({ ok: true, command, message, demo: true, device, state });
  } catch (error) {
    return res.status(400).json({ error: error instanceof Error ? error.message : 'Demo command failed' });
  }
});

if (require.main === module) {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[demo-relay] listening on http://0.0.0.0:${PORT}`);
    console.log(`[demo-relay] token: ${RELAY_TOKEN}`);
  });
}

module.exports = { app, state, device };
