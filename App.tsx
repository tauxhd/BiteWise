import React, { useEffect, useState, useRef } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './src/services/cache/queryClient';
import { supabase } from './src/services/api/supabase';
import Navigation from './src/navigation';
import AuthScreen from './src/screens/Auth/AuthScreen';
import { Colors } from './src/constants/colors';
import { Session } from '@supabase/supabase-js';
import Toast from 'react-native-toast-message';
import * as Notifications from 'expo-notifications';
import { registerForPushNotifications, savePushToken } from './src/services/notifications';

// Mobile ads — not available on web
let mobileAds: any = null;
try {
  mobileAds = require('react-native-google-mobile-ads').default;
} catch (_) {}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const notificationListener = useRef<any>(null);
  const responseListener = useRef<any>(null);

  useEffect(() => {
    try { mobileAds?.()?.initialize(); } catch (_) {}

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
      if (session) setupNotifications();
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session);
        if (session) setupNotifications();
      }
    );

    notificationListener.current = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification);
      }
    );

    responseListener.current = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('Notification tapped:', response);
      }
    );

    return () => {
      subscription.unsubscribe();
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  const setupNotifications = async () => {
    const token = await registerForPushNotifications();
    if (token) {
      await savePushToken(token);
      console.log('Push token saved:', token);
    }
  };

  if (loading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: Colors.primary.dark,
      }}>
        <ActivityIndicator size="large" color={Colors.primary.green} />
      </View>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      {session ? <Navigation /> : <AuthScreen onSuccess={() => {}} />}
      <Toast />
    </QueryClientProvider>
  );
}