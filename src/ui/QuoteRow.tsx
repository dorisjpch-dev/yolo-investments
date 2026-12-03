import { View } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';
import { AmountText } from './AmountText';
import { ChangeBadge } from './ChangeBadge';
import { Sparkline } from './Sparkline';
import type { Quote } from '@/api/types';

/** Fila de dos líneas: reemplaza la tabla de 3-4 columnas con nombres truncados. */
export function QuoteRow({ quote, onPress }: { quote: Quote; onPress: () => void }) {
  const { instrument: i } = quote;
  return (
    <Card padded={false} onPress={onPress} accessibilityLabel={`${i.symbol}, ${i.name}`} style={{ marginHorizontal: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, minHeight: 64 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text variant="title">{i.symbol}</Text>
          <Text variant="caption" color="textMuted" numberOfLines={1}>
            {i.name}
          </Text>
        </View>
        <Sparkline data={quote.intraday} changePct={quote.changePct} />
        <View style={{ alignItems: 'flex-end', gap: 2, minWidth: 96 }}>
          <AmountText value={quote.last} currency={i.currency} variant="body" />
          <ChangeBadge pct={quote.changePct} />
        </View>
      </View>
    </Card>
  );
}
