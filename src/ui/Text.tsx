import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import { typography, type ColorRole, type TypeVariant } from '@/theme/tokens';
import { fontFor } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  color?: ColorRole;
  align?: TextStyle['textAlign'];
}

export function Text({ variant = 'body', color = 'text', align, style, ...rest }: TextProps) {
  const { colors } = useTheme();
  const t = typography[variant];
  return (
    <RNText
      {...rest}
      style={[
        {
          fontFamily: fontFor(t.weight),
          fontSize: t.fontSize,
          lineHeight: t.lineHeight,
          color: colors[color],
          textAlign: align,
          fontVariant: ['tabular-nums'],
        },
        style,
      ]}
    />
  );
}
