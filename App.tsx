import 'react-native-gesture-handler';
import React, { useEffect, useCallback } from 'react';
import { Platform, UIManager, LogBox } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as ScreenOrientation from 'expo-screen-orientation';
import * as KeepAwake from 'expo-keep-awake';
import { StatusBar } from 'expo-status-bar';
import { AppProvider } from './src/context/AppContext';
import { PremiumProvider } from './src/context/PremiumContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { CommandFeedback } from './src/components/common/CommandFeedback';

// Enable layout animations on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

LogBox.ignoreLogs(['new NativeEventEmitter', 'EventEmitter.removeListener']);

SplashScreen.preventAutoHideAsync();

export default function App() {
  const onReady = useCallback(async () => {
    try {
      // Allow all orientations for keyboard support
      await ScreenOrientation.unlockAsync();
    } catch {
      // Web browsers do not expose orientation locking.
    }
    try {
      // Keep screen on while using remote
      await KeepAwake.activateKeepAwakeAsync();
    } catch {
      // Keep-awake is unavailable in some browser contexts.
    }
    await SplashScreen.hideAsync();
  }, []);

  useEffect(() => {
    onReady();
  }, [onReady]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <PremiumProvider>
            <StatusBar style="light" translucent />
            <AppNavigator />
            <CommandFeedback />
          </PremiumProvider>
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
