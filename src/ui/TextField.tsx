import { useState, type ReactNode } from 'react';
import { Platform, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { radius } from '@/theme/tokens';
import { fontFor } from '@/theme/fonts';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Props extends TextInputProps {
  label: string;
  error?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function TextField({ label, error, leading, trailing, style, onFocus, onBlur, ...rest }: Props) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const border = error ? colors.negative : focused ? colors.accent : colors.borderInput;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        {leading}
        <Text variant="label">{label}</Text>
      </View>
      <View style={[styles.box, { borderColor: border, borderWidth: focused || error ? 2 : 1, backgroundColor: colors.surface }]}>
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textSubtle}
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: colors.text, fontFamily: fontFor('500') }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null, style]}
        />
        {trailing}
      </View>
      {error ? (
        <Text variant="caption" color="negative" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  box: { flexDirection: 'row', alignItems: 'center', borderRadius: radius.md, height: 48, paddingHorizontal: 12 },
  input: { flex: 1, fontSize: 16, height: '100%' },
});
