import { View } from 'react-native';
import { AlertTriangle, Info } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Aviso en línea. `warning` para cosas que requieren atención (mercado cerrado), `info` para contexto. */
export function Banner({ tone = 'info', children }: { tone?: 'info' | 'warning'; children: ReactNode }) {
  const { colors } = useTheme();
  const bg = tone === 'warning' ? colors.warningSoft : colors.accentSoft;
  const fg = tone === 'warning' ? colors.warning : colors.accentInk;
  const Icon = tone === 'warning' ? AlertTriangle : Info;
  return (
    <View accessibilityRole="alert" style={{ flexDirection: 'row', gap: 10, padding: 12, borderRadius: radius.md, backgroundColor: bg, alignItems: 'flex-start' }}>
      <Icon size={18} color={fg} style={{ marginTop: 1 }} />
      <Text variant="bodySm" style={{ color: fg, flex: 1 }}>
        {children}
      </Text>
    </View>
  );
}
