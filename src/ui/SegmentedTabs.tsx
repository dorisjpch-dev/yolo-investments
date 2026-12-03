import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Option<T extends string> {
  value: T;
  label: string;
}

interface Props<T extends string> {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
  variant?: 'underline' | 'chip';
  inset?: number; // margen lateral de los chips; 0 cuando el contenedor ya tiene padding
}

export function SegmentedTabs<T extends string>({ options, value, onChange, variant = 'underline', inset = 16 }: Props<T>) {
  const { colors } = useTheme();

  if (variant === 'chip') {
    return (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: inset }} accessibilityRole="tablist">
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => onChange(o.value)}
              style={{ height: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: radius.pill, backgroundColor: on ? colors.accentSoft : colors.surfaceSunken }}
            >
              <Text variant="label" style={{ color: on ? colors.accentInk : colors.textMuted }}>
                {o.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    );
  }

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]} accessibilityRole="tablist">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.value)}
            style={[styles.tab, { borderBottomColor: on ? colors.accent : 'transparent' }]}
          >
            <Text variant="label" style={{ color: on ? colors.accent : colors.textMuted }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderBottomWidth: 1 },
  tab: { flex: 1, height: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, marginBottom: -1 },
});
