import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { View, ActivityIndicator } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from '@/theme';
import { useAuthStore } from '@/store/authStore';
import { useReadStore } from '@/store/readStore';

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 2, retry: 2 },
  },
});

function useProtectedRoute() {
  const { isAuthenticated, isLoading, user } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      // Not logged in and not on auth screen → send to login
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      // Logged in but still on auth screen → send to correct home
      const role = user?.role ?? 'resident';
      switch (role) {
        case 'admin':
          router.replace('/(admin)/home');
          break;
        case 'committee':
          router.replace('/(committee)/home');
          break;
        case 'support':
          router.replace('/(support)/home');
          break;
        default:
          router.replace('/(resident)/home');
          break;
      }
    }
  }, [isAuthenticated, isLoading, segments]);
}

export default function RootLayout() {
  const { loadSession, isLoading } = useAuthStore();
  const loadReadState = useReadStore((state) => state.loadReadState);

  useEffect(() => {
    loadReadState();
    loadSession().finally(() => SplashScreen.hideAsync());
  }, []);

  // Show a plain white loading screen while checking for an existing session.
  if (isLoading) {
    return (
      <View style={{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#FFFFFF',
      }}>
        <ActivityIndicator size="large" color="#1A56DB" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthGate />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

function AuthGate() {
  useProtectedRoute();

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(resident)" />
      <Stack.Screen name="(admin)" />
      <Stack.Screen name="(committee)" />
      <Stack.Screen name="(support)" />
    </Stack>
  );
}
