import { useMemo, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AmountText, Card, ChangeBadge, DonutChart, EmptyState, ErrorState, PositionRow, PriceChart, Screen, SegmentedTabs, Skeleton, Text } from '@/ui';
import { CurrencyTabs } from '@/features/CurrencyTabs';
import { HideToggle } from '@/features/HideToggle';
import { useHistory, usePositions } from '@/features/queries';
import { usePrefs } from '@/lib/prefs';
import { useTheme } from '@/theme/ThemeProvider';
import { ApiError } from '@/api';
import type { Range } from '@/api';
import { formatMoney, spokenMoney, type Currency } from '@/domain/money';

const TYPE_LABEL: Record<string, string> = { accion: 'Acciones', cedear: 'CEDEARs', bono: 'Bonos', fci: 'Fondos', caucion: 'Cauciones' };

export default function Cartera() {
  const { colors } = useTheme();
  const router = useRouter();
  const currency = usePrefs((s) => s.valuationCurrency);
  const hidden = usePrefs((s) => s.hideBalances);
  const { data, isLoading, error, refetch, isRefetching } = usePositions(currency);
  const { width } = useWindowDimensions();
  const [range, setRange] = useState<Range>('1M');
  const history = useHistory(range, currency);

  const palette = [colors.chart1, colors.chart2, colors.chart3, colors.chart4, colors.chart5];
  const groups = useMemo(() => {
    const by = new Map<string, number>();
    data?.positions.forEach((p) => by.set(p.instrument.type, (by.get(p.instrument.type) ?? 0) + Number(p.marketValue)));
    return [...by.entries()].sort((a, b) => b[1] - a[1]).map(([key, value], i) => ({ key, value, color: palette[i % palette.length], label: TYPE_LABEL[key] ?? key }));
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = groups.reduce((a, g) => a + g.value, 0) || 1;

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <View style={{ paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="heading">Cartera</Text>
        <HideToggle />
      </View>
      <CurrencyTabs />

      {error ? (
        <ErrorState message={error instanceof ApiError ? error.message : 'No pudimos cargar tu cartera.'} traceId={error instanceof ApiError ? error.traceId : undefined} onRetry={refetch} />
      ) : isLoading || !data ? (
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <Skeleton height={120} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </View>
      ) : data.positions.length === 0 ? (
        <EmptyState title="Todavía no tenés inversiones" body="Cuando compres tu primer activo, lo vas a ver acá con su rendimiento." action="Explorar el mercado" onAction={() => router.push('/mercado')} />
      ) : (
        <>
          <View style={{ paddingHorizontal: 16 }}>
            <Card>
              <Text variant="bodySm" color="textMuted">
                Tu total
              </Text>
              <AmountText value={data.totalMarketValue} currency={data.currency} variant="amountHero" hidden={hidden} />
              {!hidden && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
                  <ChangeBadge pct={data.totalReturnPct} />
                  <Text variant="bodySm" color="textMuted">
                    {formatMoney(data.totalReturnAmount, data.currency as Currency, 0)} en total
                  </Text>
                </View>
              )}
            </Card>
          </View>

          <View style={{ paddingHorizontal: 16 }}>
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <DonutChart
                size={132}
                stroke={18}
                slices={groups}
                label={hidden ? 'Distribución de tu cartera por tipo de activo' : `Distribución de tu cartera: ${groups.map((g) => `${g.label} ${Math.round((g.value / total) * 100)} por ciento`).join(', ')}. Total ${spokenMoney(data.totalMarketValue, data.currency as Currency)}`}
              />
              <View style={{ flex: 1, gap: 8 }}>
                {groups.map((g) => (
                  <View key={g.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: g.color }} />
                    <Text variant="bodySm" style={{ flex: 1 }}>
                      {g.label}
                    </Text>
                    <Text variant="label">{Math.round((g.value / total) * 100)} %</Text>
                  </View>
                ))}
              </View>
            </Card>
          </View>

          {!hidden && (
            <View style={{ paddingHorizontal: 16 }}>
              <Card>
                <Text variant="title" style={{ marginBottom: 8 }}>
                  Evolución
                </Text>
                <SegmentedTabs<Range> variant="chip" inset={0} value={range} onChange={setRange} options={[{ value: '1D', label: '1 día' }, { value: '1S', label: '1 sem.' }, { value: '1M', label: '1 mes' }, { value: '1A', label: '1 año' }]} />
                <View style={{ height: 12 }} />
                {history.data ? (
                  <>
                    <PriceChart
                      mode="line"
                      width={width - 64}
                      height={140}
                      currency={currency === 'ARS' ? 'ARS' : 'USD'}
                      label={`Evolución de tu cartera, ${range}`}
                      bars={history.data.points.map((p) => ({ t: p.t, o: p.value, h: p.value, l: p.value, c: p.value, v: 0 }))}
                    />
                    <View style={{ marginTop: 8 }}>
                      <ChangeBadge pct={history.data.changePct} suffix="en el período" />
                    </View>
                  </>
                ) : (
                  <Skeleton height={140} />
                )}
              </Card>
            </View>
          )}

          <Text variant="title" style={{ paddingHorizontal: 16 }}>
            Tus activos
          </Text>
          <View style={{ gap: 8 }}>
            {data.positions.map((p) => (
              <PositionRow key={p.instrument.symbol} position={p} currency={data.currency as Currency} hidden={hidden} onPress={() => router.push(p.instrument.type === 'fci' ? `/fondo/${p.instrument.symbol}` : `/asset/${p.instrument.symbol}`)} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
