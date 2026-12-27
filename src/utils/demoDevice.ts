import type { EchoCommand, CommandResult } from './echoControl';

const COMMAND_LABELS: Record<EchoCommand, string> = {
  power: 'Power', home: 'Home', back: 'Back', menu: 'Menu', settings: 'Settings',
  up: 'Up', down: 'Down', left: 'Left', right: 'Right', select: 'Select',
  volume_up: 'Volume Up', volume_down: 'Volume Down', mute: 'Mute',
  play_pause: 'Play/Pause', rewind: 'Rewind', fast_forward: 'Fast Forward',
  brightness_up: 'Brightness Up', brightness_down: 'Brightness Down',
  microphone: 'Microphone', camera: 'Camera', do_not_disturb: 'Do Not Disturb', rotate: 'Rotate',
  alexa_text: 'Alexa (Text)', speak: 'Speak', stop: 'Stop', set_volume: 'Set Volume',
  play: 'Play', pause: 'Pause', next: 'Next', previous: 'Previous',
  netflix: 'Netflix', prime_video: 'Prime Video', hulu: 'Hulu', disney_plus: 'Disney+',
  spotify: 'Spotify', amazon_music: 'Amazon Music', youtube: 'YouTube', twitch: 'Twitch',
  smart_home: 'Smart Home', shopping: 'Shopping', calendar: 'Calendar', communication: 'Communication',
};

export interface DemoTrack {
  title: string;
  artist: string;
  album: string;
  duration: number;
}

export interface DemoDeviceState {
  connected: boolean;
  volume: number;
  muted: boolean;
  playing: boolean;
  dnd: boolean;
  brightness: number;
  micMuted: boolean;
  cameraOn: boolean;
  screen: string;
  lastCommand: string | null;
  lastAlexaText: string | null;
  lastSpoken: string | null;
  trackIndex: number;
  progress: number;
  tracks: DemoTrack[];
}

const TRACKS: DemoTrack[] = [
  { title: 'Kitchen Morning Mix', artist: 'Amazon Music', album: 'Echo Show Demo', duration: 213 },
  { title: 'Focus Flow', artist: 'Amazon Music', album: 'Deep Focus', duration: 244 },
  { title: 'Evening Jazz', artist: 'Prime Music', album: 'After Hours', duration: 198 },
];

const APP_SCREENS: Partial<Record<EchoCommand, string>> = {
  home: 'Home',
  netflix: 'Netflix',
  prime_video: 'Prime Video',
  hulu: 'Hulu',
  disney_plus: 'Disney+',
  spotify: 'Spotify',
  amazon_music: 'Amazon Music',
  youtube: 'YouTube',
  twitch: 'Twitch',
  smart_home: 'Smart Home',
  shopping: 'Shopping',
  calendar: 'Calendar',
  communication: 'Communication',
  settings: 'Settings',
  menu: 'Menu',
};

type Listener = (state: DemoDeviceState) => void;

function cloneState(state: DemoDeviceState): DemoDeviceState {
  return { ...state, tracks: state.tracks.map(track => ({ ...track })) };
}

function createInitialState(): DemoDeviceState {
  return {
    connected: true,
    volume: 42,
    muted: false,
    playing: false,
    dnd: false,
    brightness: 70,
    micMuted: false,
    cameraOn: true,
    screen: 'Home',
    lastCommand: null,
    lastAlexaText: null,
    lastSpoken: null,
    trackIndex: 0,
    progress: 18,
    tracks: TRACKS.map(track => ({ ...track })),
  };
}

class DemoDevice {
  private state = createInitialState();
  private listeners = new Set<Listener>();

  getState(): DemoDeviceState {
    return cloneState(this.state);
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.getState());
    return () => { this.listeners.delete(listener); };
  }

  reset(): void {
    this.state = createInitialState();
    this.emit();
  }

  tick(): void {
    if (!this.state.playing) return;
    const track = this.state.tracks[this.state.trackIndex % this.state.tracks.length];
    const nextProgress = this.state.progress + 1;
    if (nextProgress >= track.duration) {
      this.state.trackIndex = (this.state.trackIndex + 1) % this.state.tracks.length;
      this.state.progress = 0;
    } else {
      this.state.progress = nextProgress;
    }
    this.emit();
  }

  sendCommand(command: EchoCommand, payload: Record<string, unknown> = {}): CommandResult {
    const label = COMMAND_LABELS[command] ?? command;
    this.state.lastCommand = label;

    switch (command) {
      case 'power':
      case 'stop':
        this.state.playing = false;
        this.state.screen = 'Home';
        return this.ok(`${label} sent to the demo Echo Show`);
      case 'home':
        this.state.screen = 'Home';
        return this.ok('Returned to the demo home screen');
      case 'back':
        this.state.screen = this.state.screen === 'Home' ? 'Home' : 'Home';
        return this.ok('Back');
      case 'menu':
      case 'settings':
      case 'select':
      case 'up':
      case 'down':
      case 'left':
      case 'right':
      case 'rotate':
        return this.ok(`${label} on the demo Echo Show`);
      case 'volume_up':
        this.state.muted = false;
        this.state.volume = Math.min(100, this.state.volume + 10);
        return this.ok(`Volume ${this.state.volume}%`);
      case 'volume_down':
        this.state.volume = Math.max(0, this.state.volume - 10);
        return this.ok(`Volume ${this.state.volume}%`);
      case 'set_volume': {
        const level = Number(payload.level);
        if (!Number.isFinite(level) || level < 0 || level > 100) {
          return this.fail('level must be between 0 and 100');
        }
        this.state.volume = Math.round(level);
        this.state.muted = this.state.volume === 0;
        return this.ok(`Volume ${this.state.volume}%`);
      }
      case 'mute':
        this.state.muted = !this.state.muted;
        return this.ok(this.state.muted ? 'Muted' : `Unmuted at ${this.state.volume}%`);
      case 'play_pause':
        this.state.playing = !this.state.playing;
        return this.ok(this.state.playing ? 'Playing' : 'Paused');
      case 'play':
        this.state.playing = true;
        return this.ok('Playing');
      case 'pause':
        this.state.playing = false;
        return this.ok('Paused');
      case 'next':
      case 'fast_forward':
        this.state.trackIndex = (this.state.trackIndex + 1) % this.state.tracks.length;
        this.state.progress = 0;
        this.state.playing = true;
        return this.ok(`Now playing ${this.currentTrack().title}`);
      case 'previous':
      case 'rewind':
        if (this.state.progress > 5) {
          this.state.progress = 0;
        } else {
          this.state.trackIndex = (this.state.trackIndex - 1 + this.state.tracks.length) % this.state.tracks.length;
          this.state.progress = 0;
        }
        return this.ok(`Now playing ${this.currentTrack().title}`);
      case 'brightness_up':
        this.state.brightness = Math.min(100, this.state.brightness + 10);
        return this.ok(`Brightness ${this.state.brightness}%`);
      case 'brightness_down':
        this.state.brightness = Math.max(10, this.state.brightness - 10);
        return this.ok(`Brightness ${this.state.brightness}%`);
      case 'microphone':
        this.state.micMuted = !this.state.micMuted;
        return this.ok(this.state.micMuted ? 'Microphone muted' : 'Microphone on');
      case 'camera':
        this.state.cameraOn = !this.state.cameraOn;
        return this.ok(this.state.cameraOn ? 'Camera on' : 'Camera off');
      case 'do_not_disturb': {
        this.state.dnd = payload.enabled === undefined ? !this.state.dnd : Boolean(payload.enabled);
        return this.ok(this.state.dnd ? 'Do Not Disturb on' : 'Do Not Disturb off');
      }
      case 'alexa_text': {
        const text = String(payload.text ?? '').trim();
        if (!text) return this.fail('text is required');
        this.state.lastAlexaText = text;
        this.applyAlexaText(text);
        return this.ok(`Alexa heard: ${text}`);
      }
      case 'speak': {
        const text = String(payload.text ?? '').trim();
        if (!text) return this.fail('text is required');
        this.state.lastSpoken = text;
        return this.ok(`Echo speaking: ${text}`);
      }
      case 'netflix':
      case 'prime_video':
      case 'hulu':
      case 'disney_plus':
      case 'spotify':
      case 'amazon_music':
      case 'youtube':
      case 'twitch':
      case 'smart_home':
      case 'shopping':
      case 'calendar':
      case 'communication':
        this.state.screen = APP_SCREENS[command] ?? label;
        if (command === 'spotify' || command === 'amazon_music') this.state.playing = true;
        return this.ok(`Opened ${this.state.screen} on the demo Echo Show`);
      default: {
        const exhaustive: never = command;
        return this.fail(`Unsupported command: ${exhaustive}`);
      }
    }
  }

  private applyAlexaText(text: string): void {
    const lower = text.toLowerCase();
    if (/\b(play|resume)\b/.test(lower) && !/\bpause\b/.test(lower)) this.state.playing = true;
    if (/\bpause\b|\bstop\b/.test(lower)) this.state.playing = false;
    if (/\bnext\b/.test(lower)) {
      this.state.trackIndex = (this.state.trackIndex + 1) % this.state.tracks.length;
      this.state.progress = 0;
      this.state.playing = true;
    }
    if (/\bvolume up\b/.test(lower)) this.state.volume = Math.min(100, this.state.volume + 10);
    if (/\bvolume down\b/.test(lower)) this.state.volume = Math.max(0, this.state.volume - 10);
    if (/\bmute\b/.test(lower)) this.state.muted = true;
    const volumeMatch = lower.match(/volume(?: set)? to (\d{1,3})/);
    if (volumeMatch) this.state.volume = Math.max(0, Math.min(100, Number(volumeMatch[1])));
  }

  private currentTrack(): DemoTrack {
    return this.state.tracks[this.state.trackIndex % this.state.tracks.length];
  }

  private ok(message: string): CommandResult {
    this.emit();
    return { success: true, message };
  }

  private fail(message: string): CommandResult {
    this.emit();
    return { success: false, message };
  }

  private emit(): void {
    const snapshot = this.getState();
    this.listeners.forEach(listener => listener(snapshot));
  }
}

export const demoDevice = new DemoDevice();
