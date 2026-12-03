import { Pressable } from 'react-native';
import type { ReactNode } from 'react';
import { size } from '@/theme/tokens';

interface Props {
  label: string; // obligatorio: lector de pantalla
  onPress: () => void;
  children: ReactNode;
}

export function IconButton({ label, onPress, children }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({ width: size.touchMin, height: size.touchMin, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}
    >
      {children}
    </Pressable>
  );
}
