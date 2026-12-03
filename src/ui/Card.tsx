import { Pressable, View, type ViewProps } from 'react-native';
import { elevation, radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';

interface Props extends ViewProps {
  onPress?: () => void;
  padded?: boolean;
}

export function Card({ onPress, padded = true, style, children, ...rest }: Props) {
  const { colors, dark } = useTheme();
  const base = [
    { backgroundColor: colors.surface, borderRadius: radius.lg, padding: padded ? 16 : 0, borderWidth: 1, borderColor: colors.border },
    !dark && elevation.card,
    style,
  ];
  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={rest.accessibilityLabel}
        accessibilityHint={rest.accessibilityHint}
        testID={rest.testID}
        onPress={onPress}
        style={({ pressed }) => [base, { opacity: pressed ? 0.92 : 1 }]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={base}>
      {children}
    </View>
  );
}
