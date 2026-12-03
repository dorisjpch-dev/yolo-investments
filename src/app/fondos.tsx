import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, EmptyState, ErrorState, Header, Screen, Skeleton, Text, ChangeBadge } from '@/ui';
import { useFunds } from '@/features/queries';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';

export default function Fondos() {
  const { colors } = useTheme();
  const router = useRouter();
  const { data, isLoading, error, refetch, isRefetching } = useFunds();
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Fondos comunes" subtitle="Invertí en cuotapartes" />
      <Screen refreshing={isRefetching} onRefresh={refetch} contentContainerStyle={{ paddingTop: 8 }}>
        {error ? (
          <ErrorState message={messageOf(error)} traceId={traceOf(error)} onRetry={refetch} />
        ) : isLoading ? (
          <View style={{ paddingHorizontal: 16, gap: 8 }}>
            <Skeleton height={96} />
            <Skeleton height={96} />
          </View>
        ) : data && data.length === 0 ? (
          <EmptyState title="Sin fondos disponibles" body="Volvé a intentar en unos minutos." />
        ) : (
          data?.map((f) => (
            <Card key={f.id} onPress={() => router.push(`/fondo/${f.id}`)} accessibilityLabel={`${f.name}, ${f.category}, riesgo ${f.risk}`} style={{ marginHorizontal: 16 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text variant="title">{f.name}</Text>
                  <Text variant="caption" color="textMuted">
                    {f.category} · Riesgo {f.risk.toLowerCase()} · {f.currency === 'ARS' ? 'Pesos' : 'Dólares'}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <ChangeBadge pct={f.yield30d} />
                  <Text variant="caption" color="textSubtle">
                    últimos 30 días
                  </Text>
                </View>
              </View>
              {Number(f.held) > 0 ? (
                <Text variant="caption" color="accent" style={{ marginTop: 8, fontWeight: '700' }}>
                  Tenés {Number(f.held).toLocaleString('es-AR', { maximumFractionDigits: 2 })} cuotapartes
                </Text>
              ) : null}
            </Card>
          ))
        )}
        <Text variant="caption" color="textSubtle" style={{ paddingHorizontal: 16 }}>
          Rendimientos pasados no garantizan rendimientos futuros. Datos de demostración.
        </Text>
      </Screen>
    </View>
  );
}
