import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, SafeAreaView, Linking } from 'react-native';
import { WebRemoteWidget } from '../components/widget/WebRemoteWidget';
import { Colors } from '../utils/colors';
import { SITE_DOMAIN, SITE_ORIGIN } from '../utils/site';

export function WebsiteScreen({
  onOpenApp,
  onOpenWidget,
}: {
  onOpenApp: () => void;
  onOpenWidget: () => void;
}) {
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.nav}>
          <Text style={styles.brand}>Echo Show Remote</Text>
          <View style={styles.navLinks}>
            <TouchableOpacity onPress={onOpenApp}><Text style={styles.navLink}>App</Text></TouchableOpacity>
            <TouchableOpacity onPress={onOpenWidget}><Text style={styles.navLink}>Widget</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => Linking.openURL('/support.html')}><Text style={styles.navLink}>Support</Text></TouchableOpacity>
          </View>
        </View>

        <View style={styles.hero}>
          <Text style={styles.kicker}>{SITE_DOMAIN}</Text>
          <Text style={styles.title}>A live website and app for your Echo Show remote.</Text>
          <Text style={styles.copy}>
            Open the full remote in the browser, keep the phone app, and use the compact widget for playback, volume, and Alexa text commands. Demo Mode works immediately with no hardware.
          </Text>
          <View style={styles.ctaRow}>
            <TouchableOpacity style={styles.primary} onPress={onOpenApp}>
              <Text style={styles.primaryText}>Open the app</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondary} onPress={onOpenWidget}>
              <Text style={styles.secondaryText}>Open the widget</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.widgetBlock}>
          <Text style={styles.sectionTitle}>Live widget</Text>
          <Text style={styles.copy}>
            This widget is appended to the website. Embed it with
            {' '}
            <Text style={styles.code}>{`${SITE_ORIGIN}/widget`}</Text>.
          </Text>
          <WebRemoteWidget />
        </View>

        <View style={styles.grid}>
          <View style={styles.feature}>
            <Text style={styles.featureTitle}>Website</Text>
            <Text style={styles.featureCopy}>Use the remote from any modern browser at {SITE_DOMAIN}.</Text>
          </View>
          <View style={styles.feature}>
            <Text style={styles.featureTitle}>App</Text>
            <Text style={styles.featureCopy}>The same remote runs as the phone and tablet app, including Demo Mode.</Text>
          </View>
          <View style={styles.feature}>
            <Text style={styles.featureTitle}>Widget</Text>
            <Text style={styles.featureCopy}>A compact control surface for the site, plus native home-screen widgets.</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <TouchableOpacity onPress={() => Linking.openURL('/privacy')}><Text style={styles.footerLink}>Privacy</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => Linking.openURL('/terms')}><Text style={styles.footerLink}>Terms</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => Linking.openURL('/support')}><Text style={styles.footerLink}>Support</Text></TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.amazonDark },
  page: { padding: 24, gap: 28, maxWidth: 980, width: '100%', alignSelf: 'center' },
  nav: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 16 },
  brand: { color: Colors.white, fontSize: 18, fontWeight: '800' },
  navLinks: { flexDirection: 'row', gap: 16 },
  navLink: { color: Colors.alexaBlue, fontWeight: '700' },
  hero: { gap: 12 },
  kicker: { color: Colors.alexaBlue, fontWeight: '800' },
  title: { color: Colors.white, fontSize: 36, fontWeight: '800', lineHeight: 42, maxWidth: 720 },
  copy: { color: Colors.lightGray, fontSize: 16, lineHeight: 24, maxWidth: 680 },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 8 },
  primary: { backgroundColor: Colors.alexaBlue, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12 },
  primaryText: { color: '#06202A', fontWeight: '800' },
  secondary: { backgroundColor: Colors.amazonNavy, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 12, borderWidth: 1, borderColor: Colors.border },
  secondaryText: { color: Colors.white, fontWeight: '800' },
  widgetBlock: { gap: 12, alignItems: 'flex-start' },
  sectionTitle: { color: Colors.white, fontSize: 22, fontWeight: '800' },
  code: { color: Colors.alexaBlue, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  feature: { flexGrow: 1, flexBasis: 220, backgroundColor: Colors.amazonNavy, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 6 },
  featureTitle: { color: Colors.white, fontWeight: '800', fontSize: 16 },
  featureCopy: { color: Colors.lightGray, lineHeight: 20 },
  footer: { flexDirection: 'row', gap: 16, paddingBottom: 24 },
  footerLink: { color: Colors.gray, fontWeight: '700' },
});
