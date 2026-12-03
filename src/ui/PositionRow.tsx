import { View } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';
import { AmountText } from './AmountText';
import { ChangeBadge } from './ChangeBadge';
import type { Position } from '@/api/types';
import type { Currency } from '@/domain/money';

export function PositionRow({ position, currency, hidden, onPress }: { position: Position; currency: Currency; hidden: boolean; onPress: () => void }) {
  const i = position.instrument;
  return (
    <Card padded={false} onPress={onPress} accessibilityLabel={`${i.symbol}, ${i.name}`} style={{ marginHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title">{i.symbol}</Text>
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {hidden ? '•••' : position.quantity} unid. · {i.name}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 2 }}>
          <AmountText value={position.marketValue} currency={currency} variant="body" hidden={hidden} />
          <ChangeBadge pct={position.returnPct} suffix="total" />
        </View>
      </View>
    </Card>
  );
}
