import { ApiError } from '../../types';
import { useSim } from '../../mock/sim';
import * as data from '../data912';

// Respuestas con la misma forma que devuelve Data912 (/live/* y /historical/*).
const RESPONSES: Record<string, unknown> = {
  '/live/arg_stocks': [
    { symbol: 'GGAL', c: 4937.5, pct_change: -3.84, v: 2236284 },
    { symbol: 'SIN', c: 0, pct_change: 0, v: 0 },
  ],
  '/live/arg_cedears': [{ symbol: 'AAL', c: 10880, pct_change: -3.71, v: 16181 }],
  '/live/arg_bonds': [
    { symbol: 'AL30', c: 81420, pct_change: -0.2, v: 236899210 },
    { symbol: 'AL30D', c: 49.176, pct_change: -0.15, v: 101314455 },
  ],
};

const fetchMock = jest.fn(async (url: string) => {
  const path = url.replace('https://data912.com', '');
  if (!(path in RESPONSES)) return { ok: false, status: 404, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => RESPONSES[path] };
});

beforeEach(() => {
  (globalThis as { fetch?: unknown }).fetch = fetchMock;
  fetchMock.mockClear();
  data.__resetMarketCacheForTests();
  useSim.setState({ marketSource: 'real' });
});

describe('Data912 como fuente de mercado', () => {
  it('mapea los paneles con su tipo y omite activos sin precio', async () => {
    const list = await data.realListMarket();
    const symbols = list.map((q) => q.instrument.symbol);
    expect(symbols).toEqual(expect.arrayContaining(['GGAL', 'AAL', 'AL30', 'AL30D']));
    expect(symbols).not.toContain('SIN');
    expect(list.find((q) => q.instrument.symbol === 'GGAL')!.instrument.type).toBe('accion');
    expect(list.find((q) => q.instrument.symbol === 'AAL')!.instrument.type).toBe('cedear');
  });

  it('marca como USD la versión "D" de un bono en pesos', async () => {
    const list = await data.realListMarket();
    expect(list.find((q) => q.instrument.symbol === 'AL30D')!.instrument.currency).toBe('USD');
    expect(list.find((q) => q.instrument.symbol === 'AL30')!.instrument.currency).toBe('ARS');
  });

  it('ordena por volumen y filtra por tipo', async () => {
    const list = await data.realListMarket();
    expect(list[0].instrument.symbol).toBe('AL30');
    const bonds = await data.realListMarket({ type: 'bono' });
    expect(bonds.every((q) => q.instrument.type === 'bono')).toBe(true);
  });

  it('el dólar MEP sale de AL30 sobre AL30D', async () => {
    const mep = await data.realMep();
    expect(mep.rate).toBe((81420 / 49.176).toFixed(2));
    expect(mep.buySymbol).toBe('AL30');
  });

  it('no inventa libro de órdenes ni cadena de opciones', async () => {
    expect(await data.realDepth('GGAL')).toEqual({ bids: [], asks: [] });
    expect((await data.realOptions('GGAL')).expiries).toEqual([]);
  });

  it('cachea: repetir la consulta no vuelve a pedir los tres paneles', async () => {
    await data.realListMarket();
    await data.realListMarket({ type: 'accion' });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('si la fuente falla, informa un error de mercado en vez de datos vacíos', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) } as never);
    await expect(data.realListMarket()).rejects.toMatchObject({ code: 'market_unavailable' });
    expect(new ApiError('x', 'market_unavailable').code).toBe('market_unavailable');
  });
});
