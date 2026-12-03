import { View } from 'react-native';
import { splitAmount, spokenMoney, currencySymbol, type Amount, type Currency } from '@/domain/money';
import { typography, type ColorRole, type TypeVariant } from '@/theme/tokens';
import { fontFor } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Props {
  value: Amount;
  currency: Currency;
  variant?: Extract<TypeVariant, 'amount' | 'amountHero' | 'title' | 'body' | 'bodySm'>;
  color?: ColorRole;
  hidden?: boolean;
  signed?: boolean;
}

/** Monto con decimales en superíndice. Oculto lee "monto oculto". */
export function AmountText({ value, currency, variant = 'amount', color = 'text', hidden, signed }: Props) {
  const { colors } = useTheme();
  const t = typography[variant];
  const p = splitAmount(value);

  if (hidden) {
    return (
      <Text variant={variant} color={color} accessibilityLabel="monto oculto">
        {currencySymbol(currency)} •••••
      </Text>
    );
  }

  const decimalSize = Math.round(t.fontSize * 0.55);
  const sign = p.negative ? '-' : signed ? '+' : '';
  return (
    <View accessible accessibilityLabel={spokenMoney(value, currency)} style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <Text variant={variant} color={color}>
        {`${sign}${currencySymbol(currency)} ${p.integer}`}
      </Text>
      <Text
        variant="caption"
        style={{ color: colors[color], fontFamily: fontFor(t.weight), fontSize: decimalSize, lineHeight: decimalSize + 2, marginTop: Math.round(t.fontSize * 0.12) }}
      >
        {p.decimals}
      </Text>
    </View>
  );
}
