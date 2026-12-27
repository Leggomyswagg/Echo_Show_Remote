import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import { Colors } from '../../utils/colors';

export function CommandFeedback() {
  const { lastResult } = useApp();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!lastResult) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 2200);
    return () => clearTimeout(timer);
  }, [lastResult]);

  return (
    <View pointerEvents="none" style={styles.wrap}>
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
    backgroundColor: 'rgba(14, 22, 38, 0.94)',
    borderColor: 'rgba(34, 211, 238, 0.35)',
  },
  toastErr: {
    backgroundColor: 'rgba(14, 22, 38, 0.94)',
    borderColor: 'rgba(251, 113, 133, 0.4)',
  },
  toastText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
});
