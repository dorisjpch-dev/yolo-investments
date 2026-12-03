import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Text } from '@/ui';
import { Illustration, type IllustrationKind } from '@/ui/Illustration';
import { useTheme } from '@/theme/ThemeProvider';
import { usePrefs } from '@/lib/prefs';
import { BROKER } from '@/config/broker';
import { openBroker } from '@/lib/openBroker';

const SLIDES: { kind: IllustrationKind; title: string; body: string }[] = [
  { kind: 'portfolio', title: 'Todo tu portafolio, en un solo lugar', body: 'Pesos, dólares, acciones, CEDEARs y bonos. Mirá cuánto tenés y cómo rinde, sin vueltas.' },
  { kind: 'order', title: 'Operá sabiendo cuánto cuesta', body: 'Antes de confirmar una orden vemos las comisiones y el total estimado. Sin sorpresas.' },
  { kind: 'privacy', title: 'Tu plata, tu control', body: 'Ocultá tus montos con un toque y confirmá cada operación con tu huella o tu rostro.' },
];

const SLIDE_MS = 4500;

export function Onboarding() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const markSeen = usePrefs((s) => s.markOnboardingSeen);
  const [index, setIndex] = useState(0);
  const [progress] = useState(() => new Animated.Value(0));
  const elapsed = useRef(0); // avance del slide actual (0..1), para pausar y reanudar sin saltos
  const last = index === SLIDES.length - 1;

  const run = useCallback(() => {
    Animated.timing(progress, { toValue: 1, duration: SLIDE_MS * (1 - elapsed.current), useNativeDriver: false }).start(({ finished }) => {
      if (finished && !last) {
        elapsed.current = 0;
        progress.setValue(0);
        setIndex((i) => Math.min(i + 1, SLIDES.length - 1));
      }
    });
  }, [progress, last]);

  const pause = () => progress.stopAnimation((v) => (elapsed.current = v));

  useEffect(() => {
    elapsed.current = 0;
    progress.setValue(0);
    run();
    return () => progress.stopAnimation();
  }, [index]); // eslint-disable-line react-hooks/exhaustive-deps

  const login = () => {
    markSeen();
    router.push('/login');
  };
  const slide = SLIDES[index];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}>
      <View style={styles.progressRow} accessibilityRole="progressbar" accessibilityLabel={`Paso ${index + 1} de ${SLIDES.length}`}>
        {SLIDES.map((_, i) => (
          <View key={i} style={[styles.seg, { backgroundColor: colors.border }]}>
            <Animated.View
              style={{
                height: '100%',
                backgroundColor: colors.accent,
                width: i < index ? '100%' : i === index ? progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) : '0%',
              }}
            />
          </View>
        ))}
      </View>
      <View style={styles.skipRow}>
        <Pressable accessibilityRole="button" accessibilityLabel="Omitir presentación" onPress={login} hitSlop={12} style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text variant="label" color="accent">
            Omitir
          </Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.body}
        accessibilityRole="adjustable"
        accessibilityLabel={`${slide.title}. ${slide.body}`}
        onPressIn={pause}
        onPressOut={run}
        onPress={() => !last && setIndex(index + 1)}
      >
        <Illustration kind={slide.kind} />
        <Text variant="heading" align="center">
          {slide.title}
        </Text>
        <Text color="textMuted" align="center">
          {slide.body}
        </Text>
      </Pressable>

      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <Button label="Ingresar a mi cuenta" variant="brand" large onPress={login} />
        <Button label="Abrir una cuenta" variant="secondary" large onPress={() => openBroker(BROKER.openAccountUrl)} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  progressRow: { flexDirection: 'row', gap: 4, paddingHorizontal: 16, marginTop: 8 },
  seg: { flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' },
  skipRow: { alignItems: 'flex-end', paddingHorizontal: 16, marginTop: 4 },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, paddingHorizontal: 32 },
});
