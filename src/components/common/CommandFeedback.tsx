import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { Colors } from '../../utils/colors';

export function CommandFeedback() {
  const { lastResult, settings, demoState } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!lastResult) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [lastResult]);

  return (
    <View pointerEvents="none" style={styles.wrap}>
      {settings.backendMode === 'demo' && (
        <View style={styles.demoBanner}>
          <MaterialCommunityIcons name="flask-outline" size={14} color={Colors.amazonDark} />
          <Text style={styles.demoText}>
            Demo Echo Show
            {demoState ? ` · ${demoState.screen} · Vol ${demoState.muted ? 0 : demoState.volume}%` : ''}
            {demoState?.playing ? ' · Playing' : ''}
          </Text>
        </View>
      )}
      {visible && lastResult && (
        <View style={[styles.toast, lastResult.success ? styles.toastOk : styles.toastErr]}>
          <MaterialCommunityIcons
            name={lastResult.success ? 'check-circle' : 'alert-circle'}
            size={16}
            color={lastResult.success ? Colors.green : Colors.red}
          />
          <Text style={[styles.toastText, { color: lastResult.success ? Colors.green : Colors.red }]}>
            {lastResult.message ?? (lastResult.success ? 'Command sent' : 'Command failed')}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 78,
    gap: 8,
    zIndex: 50,
  },
  demoBanner: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.alexaBlue,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  demoText: {
    color: Colors.amazonDark,
    fontSize: 11,
    fontWeight: '800',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  toastOk: {
    backgroundColor: 'rgba(29, 185, 84, 0.16)',
    borderColor: 'rgba(29, 185, 84, 0.4)',
  },
  toastErr: {
    backgroundColor: 'rgba(232, 39, 44, 0.16)',
    borderColor: 'rgba(232, 39, 44, 0.4)',
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
});
