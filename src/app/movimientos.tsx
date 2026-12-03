import { useState } from 'react';
import { View } from 'react-native';
import { Banner, EmptyState, ErrorState, Header, OperationRow, Screen, SegmentedTabs, Skeleton, Text, AmountText } from '@/ui';
import { Card } from '@/ui/Card';
import { useLedger, useOperations } from '@/features/queries';
import { useCancelOperation } from '@/features/useCancel';
import { usePrefs } from '@/lib/prefs';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';
import { directionOf } from '@/domain/money';

type Tab = 'ordenes' | 'movimientos';
const day = (iso: string) => new Date(iso).toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });

export default function Movimientos() {
  const { colors } = useTheme();
  const hidden = usePrefs((s) => s.hideBalances);
  const [tab, setTab] = useState<Tab>('ordenes');
  const ops = useOperations();
  const ledger = useLedger();
  const cancel = useCancelOperation();

  const pending = ops.data?.filter((o) => o.status === 'iniciada') ?? [];
  const rest = ops.data?.filter((o) => o.status !== 'iniciada') ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Movimientos" />
      <SegmentedTabs<Tab> value={tab} onChange={setTab} options={[{ value: 'ordenes', label: 'Órdenes' }, { value: 'movimientos', label: 'Movimientos de dinero' }]} />
      <Screen refreshing={ops.isRefetching || ledger.isRefetching} onRefresh={() => (tab === 'ordenes' ? ops.refetch() : ledger.refetch())} contentContainerStyle={{ paddingTop: 16 }}>
        {tab === 'ordenes' ? (
          ops.error ? (
            <ErrorState message={messageOf(ops.error)} traceId={traceOf(ops.error)} onRetry={ops.refetch} />
          ) : ops.isLoading ? (
            <View style={{ paddingHorizontal: 16, gap: 8 }}>
              <Skeleton height={90} />
              <Skeleton height={90} />
            </View>
          ) : ops.data && ops.data.length === 0 ? (
            <EmptyState title="Todavía no hiciste operaciones" body="Cuando compres, vendas o coloques una caución, vas a verla acá." />
          ) : (
            <>
              {cancel.error ? (
                <View style={{ paddingHorizontal: 16 }}>
                  <Banner tone="warning">{messageOf(cancel.error)}</Banner>
                </View>
              ) : null}
              {pending.length > 0 ? (
                <>
                  <Text variant="title" style={{ paddingHorizontal: 16 }}>
                    Pendientes ({pending.length})
                  </Text>
                  <View style={{ gap: 8 }}>
                    {pending.map((o) => (
                      <OperationRow key={o.id} op={o} hidden={hidden} onCancel={() => cancel.mutate(o.id)} cancelling={cancel.isPending && cancel.variables === o.id} />
                    ))}
                  </View>
                </>
              ) : null}
              {rest.length > 0 ? (
                <>
                  <Text variant="title" style={{ paddingHorizontal: 16 }}>
                    Historial
                  </Text>
                  <View style={{ gap: 8 }}>
                    {rest.map((o) => (
                      <OperationRow key={o.id} op={o} hidden={hidden} />
                    ))}
                  </View>
                </>
              ) : null}
            </>
          )
        ) : ledger.error ? (
          <ErrorState message={messageOf(ledger.error)} traceId={traceOf(ledger.error)} onRetry={ledger.refetch} />
        ) : ledger.isLoading ? (
          <View style={{ paddingHorizontal: 16, gap: 8 }}>
            <Skeleton height={56} />
            <Skeleton height={56} />
            <Skeleton height={56} />
          </View>
        ) : ledger.data && ledger.data.length === 0 ? (
          <EmptyState title="Sin movimientos" body="Acá vas a ver depósitos, retiros y el resultado de tus operaciones." />
        ) : (
          <View style={{ paddingHorizontal: 16 }}>
            <Card padded={false}>
              {ledger.data?.map((l, i) => {
                const dir = directionOf(l.amount);
                return (
                  <View key={l.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: colors.border }}>
                    <View style={{ flex: 1 }}>
                      <Text variant="body" numberOfLines={2}>
                        {l.description}
                      </Text>
                      <Text variant="caption" color="textMuted">
                        {day(l.ts)}
                      </Text>
                    </View>
                    <AmountText value={l.amount} currency={l.currency} variant="body" color={dir === 'up' ? 'positive' : 'text'} signed hidden={hidden} />
                  </View>
                );
              })}
            </Card>
          </View>
        )}
      </Screen>
    </View>
  );
}
