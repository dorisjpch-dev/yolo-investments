import { useCallback, useMemo, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Search, Star } from 'lucide-react-native';
import { EmptyState, ErrorState, IconButton, QuoteRow, SegmentedTabs, Skeleton, Text, TextField } from '@/ui';
import { useLiveQuotes, useMarket } from '@/features/queries';
import { useSim } from '@/api/mock/sim';
import { useTheme } from '@/theme/ThemeProvider';
import { messageOf, traceOf } from '@/lib/errors';
import type { Instrument, Quote } from '@/api';

type Filter = 'all' | Instrument['type'];

/** Lista de mercado virtualizada: solo se pintan las filas visibles, aunque haya cientos. */
export default function Mercado() {
  const { colors } = useTheme();
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const { data, isLoading, error, refetch, isRefetching } = useMarket(filter === 'all' ? undefined : filter, search);
  const source = useSim((s) => s.marketSource);

  const symbols = useMemo(() => data?.map((q) => q.instrument.symbol) ?? [], [data]);
  useLiveQuotes(symbols);

  const renderItem = useCallback(
    ({ item }: { item: Quote }) => (
      <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
        <QuoteRow quote={item} onPress={() => router.push(`/asset/${item.instrument.symbol}`)} />
      </View>
    ),
    [router],
  );

  const header = (
    <View style={{ gap: 12, paddingTop: 8, paddingBottom: 8 }}>
      <View style={{ paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="heading">Mercado</Text>
        <IconButton label="Ver mis favoritos" onPress={() => router.push('/favoritos')}>
          <Star size={22} color={colors.accent} />
        </IconButton>
      </View>
      <View style={{ paddingHorizontal: 16 }}>
        <TextField label="Buscar activo" leading={<Search size={16} color={colors.text} />} placeholder="Símbolo o nombre" value={search} onChangeText={setSearch} autoCapitalize="none" returnKeyType="search" />
      </View>
      {source === 'real' ? (
        <View style={{ paddingHorizontal: 16 }}>
          <Text variant="caption" color="textSubtle">
            Cotizaciones públicas de BYMA vía Data912. Se actualizan cada ~20 segundos y pueden tener demora.
          </Text>
        </View>
      ) : null}
      <SegmentedTabs<Filter>
        variant="chip"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', label: 'Todos' },
          { value: 'accion', label: 'Acciones' },
          { value: 'cedear', label: 'CEDEARs' },
          { value: 'bono', label: 'Bonos' },
        ]}
      />
    </View>
  );

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <ErrorState message={messageOf(error, 'No pudimos cargar el mercado.')} traceId={traceOf(error)} onRetry={refetch} />
      </View>
    );
  }
  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {header}
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height={64} />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlashList
        data={data ?? []}
        renderItem={renderItem}
        keyExtractor={(q) => q.instrument.symbol}
        ListHeaderComponent={header}
        ListEmptyComponent={<EmptyState title="No encontramos resultados" body="Probá con otro símbolo o nombre, o cambiá el filtro." />}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.accent} />}
      />
    </View>
  );
}
