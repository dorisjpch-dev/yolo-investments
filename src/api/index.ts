import type { Api } from './client';
import { mockApi } from './mock';
import * as real from './market/data912';
import { useSim } from './mock/sim';

export * from './types';
export { resetSimulation } from './mock';

const live = () => useSim.getState().marketSource === 'real';

/** Con datos reales, la cartera y las órdenes valúan con la misma fuente que el mercado. */
const withPrices =
  <A extends unknown[], R>(fn: (...a: A) => R) =>
  async (...a: A): Promise<Awaited<R>> => {
    if (live()) await real.loadMarket();
    return await fn(...a);
  };

/** Métodos de mercado: Data912 cuando la fuente es "real", simulación si no. */
const pick =
  <A extends unknown[], R>(realFn: (...a: A) => Promise<R>, mockFn: (...a: A) => Promise<R>) =>
  (...a: A) =>
    live() ? realFn(...a) : mockFn(...a);

// Punto único de enganche: la app no sabe de dónde vienen los datos.
export const api: Api = {
  login: mockApi.login,
  getBalances: mockApi.getBalances,
  getPositions: withPrices(mockApi.getPositions),
  listMarket: pick(real.realListMarket, mockApi.listMarket),
  getQuote: pick(real.realGetQuote, mockApi.getQuote),
  estimateOrder: withPrices(mockApi.estimateOrder),
  createOrder: withPrices(mockApi.createOrder),
  getBars: pick(real.realGetBars, mockApi.getBars),
  getDepth: pick(real.realDepth, mockApi.getDepth),
  getOptions: pick(real.realOptions, mockApi.getOptions),
  subscribeQuotes: (symbols, listener) => (live() ? real.realSubscribe(symbols, listener) : mockApi.subscribeQuotes(symbols, listener)),
  getPortfolioHistory: withPrices(mockApi.getPortfolioHistory),
  listOperations: mockApi.listOperations,
  getLedger: mockApi.getLedger,
  cancelOperation: mockApi.cancelOperation,
  getRepoTerms: mockApi.getRepoTerms,
  estimateRepo: mockApi.estimateRepo,
  createRepo: mockApi.createRepo,
  listFunds: mockApi.listFunds,
  validateFundOrder: mockApi.validateFundOrder,
  submitFundOrder: mockApi.submitFundOrder,
  listWatchlists: mockApi.listWatchlists,
  createWatchlist: mockApi.createWatchlist,
  renameWatchlist: mockApi.renameWatchlist,
  deleteWatchlist: mockApi.deleteWatchlist,
  addToWatchlist: mockApi.addToWatchlist,
  removeFromWatchlist: mockApi.removeFromWatchlist,
  getMepQuote: pick(real.realMep, mockApi.getMepQuote),
  estimateMep: withPrices(mockApi.estimateMep),
  submitMep: withPrices(mockApi.submitMep),
};
