import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView, Platform } from 'react-native';
import { WebRemoteWidget } from '../components/widget/WebRemoteWidget';
import { Colors } from '../utils/colors';
import { SITE_DOMAIN } from '../utils/site';

export function WidgetScreen({ onOpenSite, onOpenApp }: { onOpenSite?: () => void; onOpenApp?: () => void }) {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.page}>
        <Text style={styles.kicker}>{SITE_DOMAIN}</Text>
        <Text style={styles.heading}>Remote widget</Text>
        <Text style={styles.copy}>
          A compact Echo Show remote for the website, embeds, and quick controls. Demo Mode works immediately.
        </Text>
        <WebRemoteWidget compact />
        <View style={styles.links}>
          {onOpenApp ? (
            <TouchableOpacity style={styles.linkBtn} onPress={onOpenApp}>
              <Text style={styles.linkText}>Open full app</Text>
            </TouchableOpacity>
          ) : null}
          {onOpenSite && Platform.OS === 'web' ? (
            <TouchableOpacity style={styles.linkBtn} onPress={onOpenSite}>
              <Text style={styles.linkText}>Back to website</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.amazonDark },
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, gap: 12 },
  kicker: { color: Colors.alexaBlue, fontWeight: '800', letterSpacing: 0.4 },
  heading: { color: Colors.white, fontSize: 28, fontWeight: '800' },
  copy: { color: Colors.lightGray, textAlign: 'center', maxWidth: 420, lineHeight: 20 },
  links: { flexDirection: 'row', gap: 10, marginTop: 8 },
  linkBtn: {
    backgroundColor: Colors.amazonNavy,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  linkText: { color: Colors.white, fontWeight: '700' },
});
