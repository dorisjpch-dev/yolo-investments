import { View } from 'react-native';
import { Text } from '@/ui';
import type { ReactNode } from 'react';

export function StatRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 32 }}>
      <Text variant="bodySm" color="textMuted">
        {label}
      </Text>
      {children}
    </View>
  );
}
