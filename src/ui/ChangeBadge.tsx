import { View } from 'react-native';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react-native';
import { directionOf, formatPercent, spokenChange, type Amount } from '@/domain/money';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Ganancia/pérdida: flecha + signo + color. Nunca solo color. */
export function ChangeBadge({ pct, suffix }: { pct: Amount; suffix?: string }) {
  const { colors } = useTheme();
  const dir = directionOf(pct);
  const color = dir === 'up' ? colors.positive : dir === 'down' ? colors.negative : colors.textMuted;
  const role = dir === 'up' ? 'positive' : dir === 'down' ? 'negative' : 'textMuted';
  const Icon = dir === 'up' ? ArrowUp : dir === 'down' ? ArrowDown : Minus;
  return (
    <View accessible accessibilityLabel={spokenChange(pct)} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
      <Icon size={14} color={color} strokeWidth={3} />
      <Text variant="label" color={role}>
        {formatPercent(pct, { sign: true })}
        {suffix ? ` ${suffix}` : ''}
      </Text>
    </View>
  );
}
