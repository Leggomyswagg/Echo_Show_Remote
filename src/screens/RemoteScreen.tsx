import React, { useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useOrientation } from '../hooks/useOrientation';
import { BackgroundView } from '../components/common/BackgroundView';
import { DPad } from '../components/remote/DPad';
import { MediaControls } from '../components/remote/MediaControls';
import { VolumeDeck } from '../components/remote/VolumeDeck';
import { ActionButtons, TopControls } from '../components/remote/ActionButtons';
import { SmartAppRow } from '../components/remote/SmartAppRow';
import { FullKeyboard } from '../components/keyboard/FullKeyboard';
import { AlexaCommandModal } from '../components/alexa/AlexaCommandModal';
import { AlexaQuickComposer } from '../components/alexa/AlexaQuickComposer';
import { DeviceDiscoveryModal } from '../components/common/DeviceDiscoveryModal';
import { GenerationBadge } from '../components/common/ConnectionBadge';
import { NowPlayingScreen } from './NowPlayingScreen';
import { useApp } from '../context/AppContext';
import { Colors } from '../utils/colors';

const MODE_LABEL = {
  demo: 'Demo',
  local: 'Local Relay',
  skill: 'Cloud Relay',
} as const;

export function RemoteScreen() {
  const orientation = useOrientation();
  const { isConnected, sendAlexaText, settings, demoState } = useApp();
  const isLandscape = orientation === 'landscape';
  const [alexaModalVisible, setAlexaModalVisible] = useState(false);
  const [connectModalVisible, setConnectModalVisible] = useState(false);
  const [nowPlayingVisible, setNowPlayingVisible] = useState(false);

  const openAlexa = useCallback(() => setAlexaModalVisible(true), []);
  const closeAlexa = useCallback(() => setAlexaModalVisible(false), []);
  const openConnect = useCallback(() => setConnectModalVisible(true), []);
  const closeConnect = useCallback(() => setConnectModalVisible(false), []);

  return (
    <BackgroundView style={styles.bg}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.headerEyebrow}>Echo Show Remote</Text>
            <View style={styles.titleRow}>
              <Text style={styles.headerTitle}>Living Room</Text>
              <GenerationBadge />
            </View>
            <Text style={styles.headerSub}>
              {demoState ? `${demoState.screen}${demoState.playing ? ' · Playing' : ''}` : 'Ready for commands'}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={() => setNowPlayingVisible(true)} style={styles.iconBtn} activeOpacity={0.8}>
              <MaterialCommunityIcons name="music-note" size={18} color={Colors.alexaBlue} />
            </TouchableOpacity>
            <TouchableOpacity onPress={openConnect} style={styles.modePill} activeOpacity={0.8}>
              <View style={[styles.dot, { backgroundColor: isConnected ? Colors.green : Colors.amazonOrange }]} />
              <Text style={styles.modeText}>{MODE_LABEL[settings.backendMode]}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isLandscape ? (
          <LandscapeLayout onAlexaPress={openAlexa} onKeyboardEnter={sendAlexaText} />
        ) : (
          <PortraitLayout onAlexaPress={openAlexa} />
        )}
      </SafeAreaView>

      <AlexaCommandModal visible={alexaModalVisible} onClose={closeAlexa} />
      <DeviceDiscoveryModal visible={connectModalVisible} onClose={closeConnect} />
      <NowPlayingScreen asModal visible={nowPlayingVisible} onClose={() => setNowPlayingVisible(false)} />
    </BackgroundView>
  );
}

function PortraitLayout({ onAlexaPress }: { onAlexaPress: () => void }) {
  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.portraitContent} showsVerticalScrollIndicator={false}>
      <Section>
        <TopControls />
      </Section>

      <View style={styles.centerRow}>
        <DPad size={188} />
      </View>

      <VolumeDeck />

      <View style={styles.deck}>
        <Text style={styles.sectionLabel}>Playback</Text>
        <MediaControls />
      </View>

      <Section>
        <ActionButtons />
      </Section>

      <AlexaQuickComposer onOpenFull={onAlexaPress} />

      <Section label="Apps & Shortcuts">
        <SmartAppRow />
      </Section>

      <View style={styles.bottomPad} />
    </ScrollView>
  );
}

function LandscapeLayout({
  onAlexaPress,
  onKeyboardEnter,
}: {
  onAlexaPress: () => void;
  onKeyboardEnter: (text: string) => void;
}) {
  return (
    <View style={styles.landscapeWrapper}>
      <View style={styles.landscapeLeft}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.landscapeLeftContent}>
          <TopControls compact />
          <View style={styles.centerRow}>
            <DPad size={130} compact />
          </View>
          <VolumeDeck compact />
          <ActionButtons compact />
          <MediaControls compact />
          <AlexaQuickComposer onOpenFull={onAlexaPress} />
          <SmartAppRow compact />
        </ScrollView>
      </View>
      <View style={styles.divider} />
      <View style={styles.landscapeRight}>
        <Text style={styles.keyboardLabel}>Keyboard</Text>
        <FullKeyboard compact onEnter={onKeyboardEnter} />
      </View>
    </View>
  );
}

function Section({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <View style={styles.section}>
      {label && <Text style={styles.sectionLabel}>{label}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 12,
    gap: 12,
  },
  headerLeft: { flex: 1, gap: 4 },
  headerEyebrow: {
    color: Colors.alexaBlue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: {
    color: Colors.white,
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  headerSub: { color: Colors.gray, fontSize: 13, fontWeight: '600' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.glass,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  modePill: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.glass,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  modeText: { color: Colors.white, fontSize: 12, fontWeight: '800' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  scroll: { flex: 1 },
  portraitContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 14,
    alignItems: 'center',
  },
  centerRow: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  deck: {
    width: '100%',
    backgroundColor: Colors.glass,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.hairline,
    paddingVertical: 16,
    paddingHorizontal: 12,
    gap: 12,
    alignItems: 'center',
  },
  section: { width: '100%', alignItems: 'center', gap: 8 },
  sectionLabel: {
    color: Colors.gray,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    alignSelf: 'flex-start',
    paddingLeft: 4,
  },
  bottomPad: { height: 24 },
  landscapeWrapper: { flex: 1, flexDirection: 'row', paddingHorizontal: 10 },
  landscapeLeft: { width: '44%' },
  landscapeLeftContent: { alignItems: 'center', paddingHorizontal: 4, paddingBottom: 20, gap: 10 },
  divider: { width: 1, backgroundColor: Colors.hairline, marginHorizontal: 10 },
  landscapeRight: { flex: 1, paddingTop: 4, paddingLeft: 8 },
  keyboardLabel: {
    color: Colors.gray,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 10,
  },
});
