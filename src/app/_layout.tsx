import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';
import { fontAssets } from '@/theme/fonts';
import { useSession } from '@/lib/session';
import { AnimatedSplash } from '@/features/auth/AnimatedSplash';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 15_000, retry: 1 } },
});

function Routes() {
  const { colors, dark } = useTheme();
  const signedIn = useSession((s) => s.signedIn);
  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="asset/[symbol]" />
          <Stack.Screen name="order/[symbol]" />
          <Stack.Screen name="order/result" options={{ gestureEnabled: false }} />
          <Stack.Screen name="opciones/[symbol]" />
          <Stack.Screen name="movimientos" />
          <Stack.Screen name="favoritos" />
          <Stack.Screen name="caucion" />
          <Stack.Screen name="fondos" />
          <Stack.Screen name="fondo/[id]" />
          <Stack.Screen name="dolar-mep" />
          <Stack.Screen name="ajustes" />
        </Stack.Protected>
        <Stack.Screen name="design" />
        <Stack.Screen name="legal/[doc]" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded] = useFonts(fontAssets);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <Routes />
          {!splashDone && <AnimatedSplash onDone={() => setSplashDone(true)} />}
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
