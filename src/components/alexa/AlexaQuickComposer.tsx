import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../utils/colors';
import { useApp } from '../../context/AppContext';
import { useHaptics } from '../../hooks/useHaptics';

const CHIPS = ['Play music', 'Pause', 'Volume up', 'What\'s the weather?', 'Good night'];

export function AlexaQuickComposer({ onOpenFull }: { onOpenFull: () => void }) {
  const { sendAlexaText } = useApp();
  const haptics = useHaptics();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const send = async (value?: string) => {
    const cmd = (value ?? text).trim();
    if (!cmd || busy) return;
    haptics.medium();
    setBusy(true);
    const result = await sendAlexaText(cmd);
    setBusy(false);
    if (result.success) setText('');
  };

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Ask Alexa</Text>
        <TouchableOpacity onPress={onOpenFull} style={styles.more} activeOpacity={0.8}>
          <Text style={styles.moreText}>More</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.inputRow}>
        <MaterialCommunityIcons name="microphone-outline" size={20} color={Colors.alexaBlue} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a command"
          placeholderTextColor={Colors.gray}
          style={styles.input}
          onSubmitEditing={() => send()}
          returnKeyType="send"
          editable={!busy}
        />
        <TouchableOpacity
          onPress={() => send()}
          disabled={!text.trim() || busy}
          style={[styles.send, (!text.trim() || busy) && styles.sendDisabled]}
          activeOpacity={0.85}
        >
          <MaterialCommunityIcons name="send" size={18} color={Colors.amazonDark} />
        </TouchableOpacity>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {CHIPS.map(chip => (
          <TouchableOpacity key={chip} onPress={() => send(chip)} style={styles.chip} activeOpacity={0.8}>
            <Text style={styles.chipText}>{chip}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: Colors.glass,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.hairline,
    padding: 16,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    color: Colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  more: {
    minHeight: 32,
    justifyContent: 'center',
  },
  moreText: {
    color: Colors.alexaBlue,
    fontWeight: '700',
    fontSize: 13,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.amazonDark,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: {
    flex: 1,
    color: Colors.white,
    fontSize: 15,
    paddingVertical: 10,
  },
  send: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.alexaBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.4 },
  chips: { gap: 8, paddingRight: 8 },
  chip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 18,
    backgroundColor: Colors.amazonBlue,
    borderWidth: 1,
    borderColor: Colors.hairline,
    justifyContent: 'center',
  },
  chipText: {
    color: Colors.lightGray,
    fontSize: 12,
    fontWeight: '700',
  },
});
