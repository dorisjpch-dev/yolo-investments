import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import { useWatchlists } from './queries';

/** Favorito por símbolo: si está en cualquier lista; al tocar agrega o quita de la primera lista (la crea si no hay). */
export function useFavorite(symbol: string) {
  const qc = useQueryClient();
  const lists = useWatchlists();
  const isFavorite = !!lists.data?.some((l) => l.items.some((i) => i.symbol === symbol));

  const toggle = useMutation({
    mutationFn: async () => {
      const all = lists.data ?? [];
      if (isFavorite) {
        for (const l of all.filter((x) => x.items.some((i) => i.symbol === symbol))) await api.removeFromWatchlist(l.id, symbol);
        return;
      }
      const target = all[0] ?? (await api.createWatchlist('Mis favoritos'));
      await api.addToWatchlist(target.id, symbol);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['watchlists'] }),
  });
  return { isFavorite, toggle: () => toggle.mutate(), pending: toggle.isPending, ready: !!lists.data };
}
