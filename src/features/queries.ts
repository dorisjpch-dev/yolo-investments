import { useEffect, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api';
import type { Instrument, Operation, OperationStatus, Quote, Range } from '@/api';
import type { Currency } from '@/domain/money';

export const useBalances = () => useQuery({ queryKey: ['balances', 'AR'], queryFn: () => api.getBalances('AR') });

export const usePositions = (valuation: Currency) =>
  useQuery({ queryKey: ['positions', 'AR', valuation], queryFn: () => api.getPositions('AR', valuation) });

export const useMarket = (type: Instrument['type'] | undefined, search: string) =>
  useQuery({ queryKey: ['market', type ?? 'all', search], queryFn: () => api.listMarket({ type, search }) });

export const useQuote = (symbol: string) => useQuery({ queryKey: ['quote', symbol], queryFn: () => api.getQuote(symbol) });

export const useBars = (symbol: string, range: Range) => useQuery({ queryKey: ['bars', symbol, range], queryFn: () => api.getBars(symbol, range) });
export const useDepth = (symbol: string) => useQuery({ queryKey: ['depth', symbol], queryFn: () => api.getDepth(symbol), refetchInterval: 4000 });
export const useOptions = (symbol: string) => useQuery({ queryKey: ['options', symbol], queryFn: () => api.getOptions(symbol) });
export const useHistory = (range: Range, valuation: Currency) =>
  useQuery({ queryKey: ['history', range, valuation], queryFn: () => api.getPortfolioHistory(range, valuation) });
export const useLedger = () => useQuery({ queryKey: ['ledger'], queryFn: () => api.getLedger() });
export const useRepoTerms = (cur: 'ARS' | 'USD') => useQuery({ queryKey: ['repo-terms', cur], queryFn: () => api.getRepoTerms(cur) });
export const useFunds = () => useQuery({ queryKey: ['funds'], queryFn: () => api.listFunds() });
export const useWatchlists = () => useQuery({ queryKey: ['watchlists'], queryFn: () => api.listWatchlists() });
export const useMep = () => useQuery({ queryKey: ['mep'], queryFn: () => api.getMepQuote(), refetchInterval: 5000 });

/** Invalida todo lo que cambia cuando se mueve plata: saldos, cartera, movimientos, operaciones y fondos. */
export function useRefreshMoney() {
  const qc = useQueryClient();
  return () => {
    for (const key of ['balances', 'positions', 'ledger', 'operations', 'funds', 'history']) qc.invalidateQueries({ queryKey: [key] });
  };
}

/** Operaciones con sondeo cada 3 s; si alguna cambia de estado, refresca saldos y cartera. */
export function useOperations(status?: OperationStatus[]) {
  const refresh = useRefreshMoney();
  const last = useRef<Map<string, OperationStatus>>(new Map());
  const query = useQuery({ queryKey: ['operations', status ?? 'all'], queryFn: () => api.listOperations({ status }), refetchInterval: 3000 });

  useEffect(() => {
    if (!query.data) return;
    const next = new Map<string, OperationStatus>(query.data.map((o: Operation) => [o.id, o.status]));
    const changed = last.current.size > 0 && [...next].some(([id, st]) => last.current.get(id) !== st);
    last.current = next;
    if (changed) refresh();
  }, [query.data]); // eslint-disable-line react-hooks/exhaustive-deps
  return query;
}

/** Cotizaciones en vivo (WebSocket simulado): actualiza la caché de cotizaciones y de las listas de mercado. */
export function useLiveQuotes(symbols: string[]) {
  const qc = useQueryClient();
  const key = symbols.join(',');
  useEffect(() => {
    if (symbols.length === 0) return;
    return api.subscribeQuotes(symbols, (quotes: Quote[]) => {
      for (const q of quotes) {
        qc.setQueryData(['quote', q.instrument.symbol], q);
        qc.setQueriesData<Quote[]>({ queryKey: ['market'] }, (old) => old?.map((x) => (x.instrument.symbol === q.instrument.symbol ? q : x)));
      }
    });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
}
