import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput } from 'react-native';
import { useApp } from '../../context/AppContext';
import { EchoCommand } from '../../utils/echoControl';
import { Colors } from '../../utils/colors';

const ACTIONS: { label: string; command: EchoCommand; highlight?: boolean }[][] = [
  [
    { label: '⏮', command: 'rewind' },
    { label: '⏯', command: 'play_pause', highlight: true },
    { label: '⏭', command: 'fast_forward' },
    { label: 'Mute', command: 'mute' },
  ],
  [
    { label: 'Home', command: 'home' },
    { label: 'Back', command: 'back' },
    { label: 'Vol −', command: 'volume_down' },
    { label: 'Vol +', command: 'volume_up' },
  ],
];

export function WebRemoteWidget({ compact = false }: { compact?: boolean }) {
  const { sendCommand, sendAlexaText, isConnected, settings, demoState, lastResult, volumeLevel } = useApp();
  const [alexaText, setAlexaText] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (command: EchoCommand) => {
    setBusy(true);
    await sendCommand(command);
    setBusy(false);
  };

  const askAlexa = async () => {
    const text = alexaText.trim();
    if (!text) return;
    setBusy(true);
    await sendAlexaText(text);
    setAlexaText('');
    setBusy(false);
  };

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Echo Show Remote</Text>
          <Text style={styles.subtitle}>
            {demoState ? `${demoState.screen}${demoState.playing ? ' · Playing' : ''}` : 'Living Room'}
          </Text>
        </View>
        <View style={[styles.dot, { backgroundColor: isConnected ? Colors.green : Colors.gray }]} />
      </View>

      <Text style={styles.meta}>
        {settings.backendMode === 'demo' ? 'Demo widget' : 'Live widget'} · Volume {volumeLevel}%
      </Text>

      {ACTIONS.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map(action => (
            <TouchableOpacity
              key={action.command}
              style={[styles.btn, action.highlight && styles.btnHighlight]}
              onPress={() => run(action.command)}
              disabled={busy}
              activeOpacity={0.85}
            >
              <Text style={[styles.btnText, action.highlight && styles.btnTextHighlight]}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <View style={styles.alexaRow}>
        <TextInput
          value={alexaText}
          onChangeText={setAlexaText}
          placeholder="Ask Alexa"
          placeholderTextColor={Colors.gray}
          style={styles.input}
          onSubmitEditing={askAlexa}
          returnKeyType="send"
        />
        <TouchableOpacity style={styles.alexaBtn} onPress={askAlexa} disabled={busy} activeOpacity={0.85}>
          <Text style={styles.alexaBtnText}>Ask</Text>
        </TouchableOpacity>
      </View>

      {lastResult ? (
        <Text style={[styles.status, { color: lastResult.success ? Colors.green : Colors.red }]}>
          {lastResult.success ? (lastResult.message ?? 'Command sent') : (lastResult.message ?? 'Command failed')}
        </Text>
      ) : (
        <Text style={styles.status}>Tap a control to send a command.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#232F3E',
    borderRadius: 20,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.25)',
  },
  cardCompact: { maxWidth: 340 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: Colors.white, fontSize: 16, fontWeight: '800' },
  subtitle: { color: Colors.alexaBlue, fontSize: 12, marginTop: 2 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  meta: { color: Colors.lightGray, fontSize: 12 },
  row: { flexDirection: 'row', gap: 8 },
  btn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    backgroundColor: '#37475A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnHighlight: { backgroundColor: '#FF9900' },
  btnText: { color: Colors.white, fontSize: 13, fontWeight: '800' },
  btnTextHighlight: { color: '#131921' },
  alexaRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  input: {
    flex: 1,
    backgroundColor: '#131921',
    color: Colors.white,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  alexaBtn: {
    backgroundColor: Colors.alexaBlue,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alexaBtnText: { color: '#131921', fontWeight: '800' },
  status: { color: Colors.gray, fontSize: 12, lineHeight: 16 },
});
