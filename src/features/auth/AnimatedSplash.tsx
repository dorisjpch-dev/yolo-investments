import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { lightColors } from '@/theme/tokens';
import { Wordmark } from '@/ui/Wordmark';

/** Splash de marca: el isotipo entra con un resorte y se desvanece al terminar. */
export function AnimatedSplash({ onDone }: { onDone: () => void }) {
  const [scale] = useState(() => new Animated.Value(0.7));
  const [fade] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(1));

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, damping: 12, stiffness: 140, useNativeDriver: true }),
        Animated.timing(fade, { toValue: 1, duration: 360, useNativeDriver: true }),
      ]),
      Animated.delay(500),
      Animated.timing(out, { toValue: 0, duration: 280, useNativeDriver: true }),
    ]).start(({ finished }) => finished && onDone());
  }, [scale, fade, out, onDone]);

  return (
    <Animated.View pointerEvents="none" style={[styles.root, { opacity: out }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={{ opacity: fade, transform: [{ scale }] }}>
        <Wordmark />
      </Animated.View>
      <View />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, backgroundColor: lightColors.brandDeep, alignItems: 'center', justifyContent: 'center' },
});
