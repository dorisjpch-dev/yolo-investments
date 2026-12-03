import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';

/** Barra inferior fija para la acción principal de una pantalla. */
export function FooterBar({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={{ padding: 16, paddingBottom: insets.bottom + 16, gap: 8, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>{children}</View>;
}
