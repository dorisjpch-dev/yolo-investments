import type {
  Balance,
  Bar,
  Country,
  Depth,
  Fund,
  FundEstimate,
  FundOrderDraft,
  Instrument,
  LedgerEntry,
  MepDraft,
  MepEstimate,
  MepQuote,
  Operation,
  OperationStatus,
  OptionsChain,
  OrderDraft,
  OrderEstimate,
  OrderResult,
  PortfolioHistory,
  PositionsResponse,
  Quote,
  QuoteListener,
  Range,
  RepoDraft,
  RepoEstimate,
  RepoTerm,
  Session,
  Watchlist,
} from './types';
import type { Currency } from '@/domain/money';

/**
 * Contrato de la capa de datos. La implementación simulada (src/api/mock/) y la real (HTTP contra
 * la API pública del broker, ver src/config/broker.ts) cumplen esta misma interfaz, así que las pantallas no cambian al conectarla.
 */
export interface Api {
  login(username: string, password: string): Promise<Session>; // POST /auth/token (grant password)
  getBalances(country: Country): Promise<Balance[]>; // GET /broker/accounts/{country}/balances
  getPositions(country: Country, valuation: Currency): Promise<PositionsResponse>; // .../positions
  listMarket(filter: { type?: Instrument['type']; search?: string }): Promise<Quote[]>; // assets/panels + quote
  getQuote(symbol: string): Promise<Quote>; // GET /broker/market-data/{symbol}/quote
  estimateOrder(draft: OrderDraft): Promise<OrderEstimate>; // POST /broker/orders/estimate
  createOrder(draft: OrderDraft, idempotencyKey: string): Promise<OrderResult>; // POST /broker/orders

  getBars(symbol: string, range: Range): Promise<Bar[]>; // GET /broker/market-data/{symbol}/bars
  getDepth(symbol: string): Promise<Depth>; // GET /broker/market-data/{symbol}/depth
  getOptions(symbol: string): Promise<OptionsChain>; // GET /broker/market-data/{symbol}/options
  subscribeQuotes(symbols: string[], listener: QuoteListener): () => void; // WebSocket de cotizaciones

  getPortfolioHistory(range: Range, valuation: Currency): Promise<PortfolioHistory>; // .../portfolio/history
  listOperations(filter?: { status?: OperationStatus[] }): Promise<Operation[]>; // activities/operations
  getLedger(): Promise<LedgerEntry[]>; // GET /broker/accounts/activities
  cancelOperation(id: string): Promise<Operation>; // DELETE /broker/orders/{id}, /repos/{id}, /mutual-funds/{id}

  getRepoTerms(currency: 'ARS' | 'USD'): Promise<RepoTerm[]>; // GET /broker/market-data/repos/terms
  estimateRepo(draft: RepoDraft): Promise<RepoEstimate>; // POST /broker/repos/estimate
  createRepo(draft: RepoDraft, idempotencyKey: string): Promise<Operation>; // POST /broker/repos

  listFunds(): Promise<Fund[]>; // assets de tipo FCI
  validateFundOrder(draft: FundOrderDraft): Promise<FundEstimate>; // .../subscriptions/validate y redemptions/validate
  submitFundOrder(draft: FundOrderDraft, idempotencyKey: string): Promise<Operation>; // subscriptions / redemptions

  listWatchlists(): Promise<Watchlist[]>; // GET /broker/watchlists
  createWatchlist(name: string): Promise<Watchlist>;
  renameWatchlist(id: string, name: string): Promise<Watchlist>;
  deleteWatchlist(id: string): Promise<void>;
  addToWatchlist(id: string, symbol: string): Promise<Watchlist>;
  removeFromWatchlist(id: string, symbol: string): Promise<Watchlist>;

  getMepQuote(): Promise<MepQuote>; // derivado de AL30 / AL30D
  estimateMep(draft: MepDraft): Promise<MepEstimate>;
  submitMep(draft: MepDraft, idempotencyKey: string): Promise<Operation>;
}
