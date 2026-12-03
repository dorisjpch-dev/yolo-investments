import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Star } from 'lucide-react-native';
import { AmountText, Banner, Button, Card, ChangeBadge, ErrorState, Header, IconButton, LinkRow, PriceChart, Screen, SegmentedTabs, Skeleton, Text } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useBars, useDepth, useLiveQuotes, usePositions, useQuote } from '@/features/queries';
import { useFavorite } from '@/features/useFavorite';
import { usePrefs } from '@/lib/prefs';
import { useSim } from '@/api/mock/sim';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';
import type { Range } from '@/api';

export default function AssetDetail() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const hidden = usePrefs((s) => s.hideBalances);
  const source = useSim((s) => s.marketSource);
  const [range, setRange] = useState<Range>(source === 'real' ? '1M' : '1D');
  const [mode, setMode] = useState<'line' | 'candles'>('line');

  useLiveQuotes([symbol]);
  const quote = useQuote(symbol);
  const bars = useBars(symbol, range);
  const depth = useDepth(symbol);
  const positions = usePositions('ARS');
  const fav = useFavorite(symbol);
  const holding = positions.data?.positions.find((p) => p.instrument.symbol === symbol);
  const q = quote.data;
  const cur = q?.instrument.currency === 'ARS' ? 'ARS' : 'USD';

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header
        title={symbol}
        subtitle={q?.instrument.name}
        right={
          <IconButton label={fav.isFavorite ? 'Quitar de favoritos' : 'Agregar a favoritos'} onPress={fav.toggle}>
            <Star size={22} color={colors.accent} fill={fav.isFavorite ? colors.accent : 'transparent'} />
          </IconButton>
        }
      />
      <Screen refreshing={quote.isRefetching} onRefresh={quote.refetch} contentContainerStyle={{ paddingTop: 8 }}>
        {quote.error ? (
          <ErrorState message={messageOf(quote.error, 'No pudimos cargar este activo.')} traceId={traceOf(quote.error)} onRetry={quote.refetch} />
        ) : !q ? (
          <View style={{ paddingHorizontal: 16, gap: 12 }}>
            <Skeleton width={180} height={38} />
            <Skeleton height={200} />
          </View>
        ) : (
          <View style={{ paddingHorizontal: 16, gap: 16 }}>
            {!q.marketOpen ? <Banner tone="warning">El mercado está cerrado. Podés dejar una orden: se procesa cuando abra.</Banner> : null}
            <View style={{ gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: q.marketOpen ? colors.positive : colors.textSubtle }} />
                <Text variant="caption" color="textMuted">
                  {q.marketOpen ? 'Mercado abierto' : 'Mercado cerrado'} · plazo {q.term}
                </Text>
              </View>
              <AmountText value={q.last} currency={q.instrument.currency} variant="amountHero" />
              <ChangeBadge pct={q.changePct} suffix="hoy" />
            </View>

            <Card>
              <SegmentedTabs<Range> variant="chip" inset={0} value={range} onChange={setRange} options={[...(source === 'real' ? [] : [{ value: '1D' as const, label: '1 día' }]), { value: '1S' as const, label: '1 sem.' }, { value: '1M' as const, label: '1 mes' }, { value: '1A' as const, label: '1 año' }]} />
              <View style={{ height: 12 }} />
              {bars.isLoading || !bars.data ? (
                <Skeleton height={180} />
              ) : (
                <PriceChart bars={bars.data} mode={mode} width={width - 64} currency={cur} label={`Gráfico de ${symbol}, ${range}`} />
              )}
              <View style={{ height: 12 }} />
              <SegmentedTabs<'line' | 'candles'> variant="chip" inset={0} value={mode} onChange={setMode} options={[{ value: 'line', label: 'Línea' }, { value: 'candles', label: 'Velas' }]} />
            </Card>

            <Card>
              <StatRow label="Mínimo del día">
                <AmountText value={q.low} currency={q.instrument.currency} variant="bodySm" />
              </StatRow>
              <StatRow label="Máximo del día">
                <AmountText value={q.high} currency={q.instrument.currency} variant="bodySm" />
              </StatRow>
              <StatRow label="Volumen">
                <Text variant="label">{q.volume.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</Text>
              </StatRow>
            </Card>

            <Card>
              <Text variant="title" style={{ marginBottom: 8 }}>
                Libro de órdenes
              </Text>
              {depth.data && depth.data.bids.length === 0 && depth.data.asks.length === 0 ? (
                <Text variant="bodySm" color="textMuted">
                  El libro de órdenes no está disponible con datos públicos.
                </Text>
              ) : depth.data ? (
                <View style={{ flexDirection: 'row', gap: 16 }}>
                  {(['bids', 'asks'] as const).map((side) => (
                    <View key={side} style={{ flex: 1, gap: 4 }}>
                      <Text variant="caption" color={side === 'bids' ? 'positive' : 'negative'} style={{ fontWeight: '700' }}>
                        {side === 'bids' ? 'Compra' : 'Venta'}
                      </Text>
                      {depth.data[side].map((l, i) => (
                        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                          <Text variant="caption" color="textMuted">
                            {l.size}
                          </Text>
                          <Text variant="caption">{Number(l.price).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                <Skeleton height={100} />
              )}
            </Card>

            {q.instrument.type === 'accion' ? (
              <Card padded={false}>
                <View style={{ paddingHorizontal: 16 }}>
                  <LinkRow title="Opciones" body="Ver la cadena de calls y puts" onPress={() => router.push(`/opciones/${symbol}`)} right={<ChevronRight size={20} color={colors.textMuted} />} />
                </View>
              </Card>
            ) : null}

            {holding ? (
              <Card>
                <Text variant="title" style={{ marginBottom: 4 }}>
                  Tu tenencia
                </Text>
                <StatRow label="Valorizado">
                  <AmountText value={holding.marketValue} currency="ARS" variant="bodySm" hidden={hidden} />
                </StatRow>
                <StatRow label="Rendimiento">
                  <ChangeBadge pct={holding.returnPct} />
                </StatRow>
                <StatRow label="Precio promedio de compra">
                  <AmountText value={holding.avgCost} currency={cur} variant="bodySm" hidden={hidden} />
                </StatRow>
                <StatRow label="Cantidad">
                  <Text variant="label">{hidden ? '•••' : holding.quantity}</Text>
                </StatRow>
                <StatRow label="Disponible para operar">
                  <Text variant="label">{hidden ? '•••' : holding.available}</Text>
                </StatRow>
              </Card>
            ) : null}
          </View>
        )}
      </Screen>

      <View style={{ flexDirection: 'row', gap: 12, padding: 16, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <View style={{ flex: 1 }}>
          <Button label="Vender" variant="ghost" large disabled={!holding} hint="No tenés este activo para vender" onPress={() => router.push(`/order/${symbol}?side=sell`)} />
        </View>
        <View style={{ flex: 1 }}>
          <Button label={holding ? 'Comprar más' : 'Comprar'} large onPress={() => router.push(`/order/${symbol}?side=buy`)} />
        </View>
      </View>
    </View>
  );
}
