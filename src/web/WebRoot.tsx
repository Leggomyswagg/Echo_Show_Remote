import React, { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { AppNavigator } from '../navigation/AppNavigator';
import { WebsiteScreen } from '../screens/WebsiteScreen';
import { WidgetScreen } from '../screens/WidgetScreen';
import { getWebRoute, routePath, WebRoute } from '../utils/webRoute';

function currentRoute(): WebRoute {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return 'app';
  return getWebRoute(window.location.pathname);
}

export function WebRoot() {
  const [route, setRoute] = useState<WebRoute>(currentRoute);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onPop = () => setRoute(currentRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const go = useCallback((next: WebRoute) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.history.pushState({}, '', routePath(next));
    }
    setRoute(next);
  }, []);

  if (route === 'site') {
    return <WebsiteScreen onOpenApp={() => go('app')} onOpenWidget={() => go('widget')} />;
  }
  if (route === 'widget') {
    return <WidgetScreen onOpenSite={() => go('site')} onOpenApp={() => go('app')} />;
  }
  return <AppNavigator />;
}
