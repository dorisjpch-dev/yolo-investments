import { Pressable, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

/** Fila tocable de lista: ícono, título, descripción opcional y flecha. */
export function LinkRow({ icon, title, body, right, onPress }: { icon?: ReactNode; title: string; body?: string; right?: ReactNode; onPress?: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={body ? `${title}. ${body}` : title}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 8, opacity: pressed ? 0.6 : 1 })}
    >
      {icon}
      <View style={{ flex: 1 }}>
        <Text variant="body" style={{ fontWeight: '600' }}>
          {title}
        </Text>
        {body ? (
          <Text variant="caption" color="textMuted">
            {body}
          </Text>
        ) : null}
      </View>
      {right}
      {onPress && !right ? <ChevronRight size={20} color={colors.textMuted} /> : null}
    </Pressable>
  );
}
