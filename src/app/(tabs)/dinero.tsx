import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDownToLine, ArrowUpFromLine, Landmark, ListOrdered } from 'lucide-react-native';
import { AmountText, Card, ErrorState, Screen, Skeleton, Text } from '@/ui';
import { CurrencyTabs } from '@/features/CurrencyTabs';
import { HideToggle } from '@/features/HideToggle';
import { useBalances } from '@/features/queries';
import { usePrefs } from '@/lib/prefs';
import { useTheme } from '@/theme/ThemeProvider';
import { BROKER } from '@/config/broker';
import { openBroker } from '@/lib/openBroker';
import { ApiError } from '@/api';

// Ingresar, retirar y cuentas no están en la API pública: se hacen en el sitio del broker.

export default function Dinero() {
  const { colors } = useTheme();
  const router = useRouter();
  const currency = usePrefs((s) => s.valuationCurrency);
  const hidden = usePrefs((s) => s.hideBalances);
  const { data, isLoading, error, refetch, isRefetching } = useBalances();
  const balance = data?.find((b) => b.currency === (currency === 'ARS' ? 'ARS' : 'USD'));

  const tile = (Icon: typeof Landmark, label: string, onPress?: () => void) => (
    <Pressable key={label} accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={{ flex: 1 }}>
      <Card padded={false} style={{ alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 80, paddingHorizontal: 4 }}>
        <Icon size={24} color={colors.accent} />
        <Text variant="caption" align="center" numberOfLines={2}>
          {label}
        </Text>
      </Card>
    </Pressable>
  );

  return (
    <Screen refreshing={isRefetching} onRefresh={refetch}>
      <View style={{ paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="heading">Dinero</Text>
        <HideToggle />
      </View>
      <CurrencyTabs />

      <View style={{ paddingHorizontal: 16, gap: 16 }}>
        {error ? (
          <ErrorState message={error instanceof ApiError ? error.message : 'No pudimos cargar tus saldos.'} traceId={error instanceof ApiError ? error.traceId : undefined} onRetry={refetch} />
        ) : (
          <Card>
            <Text variant="bodySm" color="textMuted">
              Disponible para operar
            </Text>
            {isLoading || !balance ? (
              <Skeleton width={200} height={38} style={{ marginTop: 8 }} />
            ) : (
              <>
                <AmountText value={balance.available} currency={balance.currency} variant="amountHero" hidden={hidden} />
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 12 }} />
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <View style={{ gap: 2 }}>
                    <Text variant="caption" color="textMuted">
                      Comprometido en órdenes pendientes
                    </Text>
                    <AmountText value={balance.committed} currency={balance.currency} variant="bodySm" hidden={hidden} />
                  </View>
                  <View style={{ gap: 2, alignItems: 'flex-end' }}>
                    <Text variant="caption" color="textMuted">
                      Total
                    </Text>
                    <AmountText value={balance.total} currency={balance.currency} variant="bodySm" hidden={hidden} />
                  </View>
                </View>
              </>
            )}
          </Card>
        )}

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {tile(ArrowDownToLine, 'Ingresar dinero', () => openBroker(BROKER.siteUrl))}
          {tile(ArrowUpFromLine, 'Retirar dinero', () => openBroker(BROKER.siteUrl))}
          {tile(ListOrdered, 'Movimientos', () => router.push('/movimientos'))}
          {tile(Landmark, 'Cuentas', () => openBroker(BROKER.siteUrl))}
        </View>
        <Text variant="caption" color="textSubtle">
          Ingresar, retirar y administrar cuentas se hace en el sitio de tu broker. Te llevamos hasta ahí.
        </Text>
      </View>
    </Screen>
  );
}
