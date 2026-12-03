import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Banner, Card, EmptyState, ErrorState, Header, Screen, SegmentedTabs, Skeleton, Text } from '@/ui';
import { useOptions } from '@/features/queries';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney } from '@/domain/money';

export default function Opciones() {
  const { symbol } = useLocalSearchParams<{ symbol: string }>();
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useOptions(symbol);
  const [expiry, setExpiry] = useState(0);
  const chain = data?.expiries[expiry];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`Opciones de ${symbol}`} subtitle="Solo lectura" />
      <Screen contentContainerStyle={{ paddingTop: 8 }}>
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          <Banner>Por ahora podés ver precios de la cadena. Operar y ejercer opciones se hace desde la app de tu broker.</Banner>
          {error ? (
            <ErrorState message={messageOf(error)} traceId={traceOf(error)} onRetry={refetch} />
          ) : isLoading ? (
            <Skeleton height={240} />
          ) : !data || data.expiries.length === 0 ? (
            <EmptyState title="Sin opciones" body="Este activo no tiene opciones listadas." />
          ) : (
            <>
              <SegmentedTabs<string> variant="chip" inset={0} value={String(expiry)} onChange={(v) => setExpiry(Number(v))} options={data.expiries.map((e, i) => ({ value: String(i), label: `Vence ${e.date.split('-').reverse().slice(0, 2).join('/')}` }))} />
              <Card padded={false}>
                <View style={{ flexDirection: 'row', padding: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <Text variant="caption" color="positive" style={{ flex: 1, fontWeight: '700' }}>
                    Call
                  </Text>
                  <Text variant="caption" align="center" style={{ flex: 1, fontWeight: '700' }}>
                    Ejercicio
                  </Text>
                  <Text variant="caption" color="negative" align="right" style={{ flex: 1, fontWeight: '700' }}>
                    Put
                  </Text>
                </View>
                {chain?.rows.map((r) => (
                  <View key={r.strike} style={{ flexDirection: 'row', padding: 12, alignItems: 'center' }} accessible accessibilityLabel={`Ejercicio ${r.strike}: call ${r.callPrice}, put ${r.putPrice}`}>
                    <Text variant="bodySm" style={{ flex: 1 }}>
                      {formatMoney(r.callPrice, 'ARS')}
                    </Text>
                    <Text variant="label" align="center" style={{ flex: 1 }}>
                      {formatMoney(r.strike, 'ARS', 0)}
                    </Text>
                    <Text variant="bodySm" align="right" style={{ flex: 1 }}>
                      {formatMoney(r.putPrice, 'ARS')}
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          )}
        </View>
      </Screen>
    </View>
  );
}
