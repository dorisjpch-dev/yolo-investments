import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { Banner, Button, Card, EmptyState, ErrorState, Header, QuoteRow, Screen, Skeleton, Text, TextField } from '@/ui';
import { useLiveQuotes, useMarket, useWatchlists } from '@/features/queries';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';

export default function Favoritos() {
  const { colors } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const lists = useWatchlists();
  const market = useMarket(undefined, '');
  const [name, setName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [renaming, setRenaming] = useState<{ id: string; name: string }>();

  const symbols = [...new Set(lists.data?.flatMap((l) => l.items.map((i) => i.symbol)) ?? [])];
  useLiveQuotes(symbols);

  const done = () => qc.invalidateQueries({ queryKey: ['watchlists'] });
  const create = useMutation({ mutationFn: () => api.createWatchlist(name), onSuccess: () => { setName(''); done(); } });
  const remove = useMutation({ mutationFn: (id: string) => api.deleteWatchlist(id), onSuccess: () => { setConfirmDelete(undefined); done(); } });
  const rename = useMutation({ mutationFn: ({ id, name }: { id: string; name: string }) => api.renameWatchlist(id, name), onSuccess: () => { setRenaming(undefined); done(); } });
  const removeItem = useMutation({ mutationFn: ({ id, symbol }: { id: string; symbol: string }) => api.removeFromWatchlist(id, symbol), onSuccess: done });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Favoritos" />
      <Screen contentContainerStyle={{ paddingTop: 8 }} keyboardShouldPersistTaps="handled">
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <TextField label="Nueva lista" placeholder="Ej.: Dividendos" value={name} onChangeText={setName} maxLength={30} error={create.error ? messageOf(create.error) : undefined} />
          <Button label="Crear lista" variant="secondary" loading={create.isPending} disabled={!name.trim()} hint="Escribí un nombre para la lista" onPress={() => create.mutate()} />
        </View>

        {lists.error ? (
          <ErrorState message={messageOf(lists.error)} traceId={traceOf(lists.error)} onRetry={lists.refetch} />
        ) : lists.isLoading ? (
          <View style={{ paddingHorizontal: 16 }}>
            <Skeleton height={120} />
          </View>
        ) : lists.data && lists.data.length === 0 ? (
          <EmptyState title="Todavía no tenés listas" body="Creá una lista, o tocá la estrella en cualquier activo para guardarlo." />
        ) : (
          lists.data?.map((l) => (
            <View key={l.id} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 }}>
                <Text variant="title">
                  {l.name} ({l.items.length})
                </Text>
                {renaming?.id === l.id ? (
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <TextField label="Nombre de la lista" value={renaming.name} onChangeText={(name) => setRenaming({ id: l.id, name })} maxLength={30} error={rename.error && rename.variables?.id === l.id ? messageOf(rename.error) : undefined} />
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 8, justifyContent: 'flex-end' }}>
                      <Button label="Cancelar" variant="ghost" onPress={() => setRenaming(undefined)} />
                      <Button label="Guardar" variant="secondary" loading={rename.isPending} disabled={!renaming.name.trim()} hint="Escribí un nombre" onPress={() => rename.mutate({ id: l.id, name: renaming.name })} />
                    </View>
                  </View>
                ) : confirmDelete === l.id ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button label="Cancelar" variant="ghost" onPress={() => setConfirmDelete(undefined)} />
                    <Button label="Eliminar" variant="destructive" loading={remove.isPending} onPress={() => remove.mutate(l.id)} />
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row' }}>
                    <Button label="Renombrar" variant="ghost" onPress={() => setRenaming({ id: l.id, name: l.name })} />
                    <Button label="Eliminar lista" variant="ghost" onPress={() => setConfirmDelete(l.id)} />
                  </View>
                )}
              </View>
              {l.items.length === 0 ? (
                <View style={{ paddingHorizontal: 16 }}>
                  <Banner>Esta lista está vacía. Agregá activos con la estrella del detalle.</Banner>
                </View>
              ) : (
                l.items.map((it) => {
                  const q = market.data?.find((x) => x.instrument.symbol === it.symbol);
                  return q ? (
                    <View key={it.symbol} style={{ gap: 4 }}>
                      <QuoteRow quote={q} onPress={() => router.push(`/asset/${it.symbol}`)} />
                      <View style={{ paddingHorizontal: 16, alignItems: 'flex-end' }}>
                        <Button label={`Quitar ${it.symbol}`} variant="ghost" onPress={() => removeItem.mutate({ id: l.id, symbol: it.symbol })} />
                      </View>
                    </View>
                  ) : (
                    <View key={it.symbol} style={{ paddingHorizontal: 16 }}>
                      <Card>
                        <Skeleton height={32} />
                      </Card>
                    </View>
                  );
                })
              )}
            </View>
          ))
        )}
      </Screen>
    </View>
  );
}
