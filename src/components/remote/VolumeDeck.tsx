import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Colors } from '../../utils/colors';
import { useApp } from '../../context/AppContext';
import { useHaptics } from '../../hooks/useHaptics';

export function VolumeDeck({ compact = false }: { compact?: boolean }) {
  const { sendCommand, volumeLevel, muted } = useApp();
  const haptics = useHaptics();
  const pct = Math.max(0, Math.min(100, volumeLevel));

  const press = (cmd: 'volume_up' | 'volume_down' | 'mute') => {
    haptics.light();
    sendCommand(cmd);
  };

  return (
    <View style={[styles.card, compact && styles.cardCompact]}>
      <View style={styles.header}>
        <Text style={styles.label}>Volume</Text>
        <Text style={styles.value}>{muted ? 'Muted' : `${pct}%`}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${muted ? 0 : pct}%` }]} />
      </View>
      <View style={styles.row}>
        <TouchableOpacity onPress={() => press('volume_down')} style={styles.btn} activeOpacity={0.8}>
          <MaterialCommunityIcons name="volume-minus" size={compact ? 18 : 22} color={Colors.white} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => press('mute')} style={[styles.btn, styles.mute]} activeOpacity={0.8}>
          <MaterialCommunityIcons name={muted ? 'volume-off' : 'volume-high'} size={compact ? 18 : 22} color={Colors.amazonDark} />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => press('volume_up')} style={styles.btn} activeOpacity={0.8}>
          <MaterialCommunityIcons name="volume-plus" size={compact ? 18 : 22} color={Colors.white} />
        </TouchableOpacity>
      </View>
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
  cardCompact: {
    padding: 12,
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  label: {
    color: Colors.gray,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  value: {
    color: Colors.alexaBlue,
    fontSize: 16,
    fontWeight: '800',
  },
  track: {
    height: 8,
    borderRadius: 99,
    backgroundColor: Colors.amazonBlue,
    overflow: 'hidden',
  },
  fill: {
    height: 8,
    borderRadius: 99,
    backgroundColor: Colors.alexaBlue,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  btn: {
    minWidth: 48,
    minHeight: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.buttonBg,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  mute: {
    backgroundColor: Colors.alexaBlue,
    borderColor: Colors.alexaBlue,
  },
});
