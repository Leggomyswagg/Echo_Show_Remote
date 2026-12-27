import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  ReactNode,
} from 'react';
import { AppSettings, Storage } from '../utils/storage';
import { EchoControlClient, EchoCommand, CommandResult } from '../utils/echoControl';
import { RelayCredentials } from '../utils/relayCredentials';
import { demoDevice, DemoDeviceState } from '../utils/demoDevice';

interface AppContextValue {
  settings: AppSettings;
  relayToken: string | null;
  updateRelayToken: (token: string | null) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  sendCommand: (cmd: EchoCommand, payload?: Record<string, unknown>) => Promise<CommandResult>;
  sendAlexaText: (text: string) => Promise<CommandResult>;
  isConnected: boolean;
  checkConnection: () => Promise<void>;
  commandHistory: string[];
  refreshHistory: () => Promise<void>;
  lastResult: CommandResult | null;
  demoState: DemoDeviceState | null;
  volumeLevel: number;
  muted: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>({
    backgroundType: 'default',
    backgroundColor: '#070B14',
    backgroundImage: null,
    backgroundGradient: ['#070B14', '#0E1626'],
    deviceIp: '192.168.1.100',
    devicePort: '8080',
    echoGeneration: 'show10',
    hapticsEnabled: true,
    backendMode: 'demo',
    alexaUserId: null,
  });
  const [isConnected, setIsConnected] = useState(false);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [relayToken, setRelayToken] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<CommandResult | null>(null);
  const [demoState, setDemoState] = useState<DemoDeviceState | null>(demoDevice.getState());
  const [volumeLevel, setVolumeLevel] = useState(42);
  const [muted, setMuted] = useState(false);
  const settingsRef = useRef(settings);
  const tokenRef = useRef<string | null>(null);
  const [client, setClient] = useState<EchoControlClient>(
    () => new EchoControlClient({ mode: 'demo' })
  );
  const clientRef = useRef(client);

  const configureClient = useCallback((s: AppSettings, token: string | null) => {
    const nextClient = new EchoControlClient({
      ip: s.deviceIp, port: s.devicePort, mode: s.backendMode,
      alexaUserId: s.alexaUserId, relayToken: token,
    });
    clientRef.current = nextClient;
    setClient(nextClient);
  }, []);

  useEffect(() => {
    Promise.all([Storage.getSettings(), RelayCredentials.getToken().catch(() => null)]).then(([s, token]) => {
      settingsRef.current = s;
      tokenRef.current = token;
      setSettings(s);
      setRelayToken(token);
      configureClient(s, token);
    });
    refreshHistory();
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    setSettings(next);
    if (
      patch.deviceIp !== undefined || patch.devicePort !== undefined
      || patch.backendMode !== undefined || patch.alexaUserId !== undefined
    ) {
      configureClient(next, tokenRef.current);
    }
    await Storage.saveSettings(patch);
  }, [configureClient]);

  const updateRelayToken = useCallback(async (value: string | null) => {
    const token = value?.trim() || null;
    await RelayCredentials.saveToken(token);
    tokenRef.current = token;
    setRelayToken(token);
    configureClient(settingsRef.current, token);
  }, [configureClient]);

  const checkConnection = useCallback(async () => {
    const ok = await clientRef.current.ping();
    setIsConnected(ok);
  }, [client]);

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 15000);
    return () => clearInterval(interval);
  }, [checkConnection]);

  useEffect(() => {
    if (settings.backendMode !== 'demo') {
      setDemoState(null);
      return;
    }
    const unsubscribe = demoDevice.subscribe(setDemoState);
    const ticker = setInterval(() => demoDevice.tick(), 1000);
    return () => {
      unsubscribe();
      clearInterval(ticker);
    };
  }, [settings.backendMode]);

  const sendCommand = useCallback(async (
    cmd: EchoCommand,
    payload?: Record<string, unknown>
  ): Promise<CommandResult> => {
    const result = await clientRef.current.sendCommand(cmd, payload);
    setLastResult(result);
    if (result.success) {
      setIsConnected(true);
      if (cmd === 'volume_up') setVolumeLevel(v => Math.min(100, v + 10));
      if (cmd === 'volume_down') setVolumeLevel(v => Math.max(0, v - 10));
      if (cmd === 'set_volume' && typeof payload?.level === 'number') {
        setVolumeLevel(Math.max(0, Math.min(100, Math.round(payload.level))));
      }
      if (cmd === 'mute') setMuted(m => !m);
      if (cmd === 'volume_up' || cmd === 'set_volume') setMuted(false);
    }
    else if (/unreachable|timeout|not configured|not reachable/i.test(result.message ?? '')) {
      setIsConnected(false);
    }
    return result;
  }, [client]);

  const sendAlexaText = useCallback(async (text: string): Promise<CommandResult> => {
    const result = await clientRef.current.sendAlexaText(text);
    setLastResult(result);
    if (result.success) {
      setIsConnected(true);
      await Storage.addCommandToHistory(text);
      await refreshHistory();
    } else if (/unreachable|timeout|not configured|not reachable/i.test(result.message ?? '')) {
      setIsConnected(false);
    }
    return result;
  }, [client]);

  const refreshHistory = useCallback(async () => {
    const h = await Storage.getCommandHistory();
    setCommandHistory(h);
  }, []);

  return (
    <AppContext.Provider value={{
      settings,
      relayToken,
      updateRelayToken,
      updateSettings,
      sendCommand,
      sendAlexaText,
      isConnected,
      checkConnection,
      commandHistory,
      refreshHistory,
      lastResult,
      demoState,
      volumeLevel: demoState ? (demoState.muted ? 0 : demoState.volume) : (muted ? 0 : volumeLevel),
      muted: demoState ? demoState.muted : muted,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
