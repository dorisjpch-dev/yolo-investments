import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from 'react-native';
import type { ReactNode } from 'react';
import { radius, size } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

type Variant = 'primary' | 'brand' | 'secondary' | 'ghost' | 'destructive';

interface ButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  label: string;
  variant?: Variant;
  large?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  hint?: string; // por qué está deshabilitado / qué falta
}

export function Button({ label, variant = 'primary', large, loading, icon, hint, disabled, ...rest }: ButtonProps) {
  const { colors } = useTheme();
  const off = disabled || loading;
  const palette = {
    primary: { bg: colors.accent, fg: colors.onAccent },
    brand: { bg: colors.brandDeep, fg: colors.onBrandDeep },
    secondary: { bg: colors.accentSoft, fg: colors.accentInk },
    ghost: { bg: 'transparent', fg: colors.accent },
    destructive: { bg: colors.danger, fg: colors.onDanger },
  }[variant];
  const bg = disabled ? colors.disabledBg : palette.bg;
  const fg = disabled ? colors.disabledText : palette.fg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={disabled ? hint : undefined}
      accessibilityState={{ disabled: !!off, busy: !!loading }}
      disabled={off}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: bg, height: large ? size.controlLg : size.controlMd, opacity: pressed ? 0.88 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
        variant === 'ghost' && { borderWidth: 1, borderColor: colors.accent },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <Text variant="title" style={{ color: fg, fontSize: 16 }}>
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
