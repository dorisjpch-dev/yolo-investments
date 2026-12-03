import { api } from '@/api';
import { db } from '../db';
import { useSim } from '../sim';
import type { OrderDraft } from '@/api';

const draft = (over: Partial<OrderDraft> = {}): OrderDraft => ({
  symbol: 'GGAL', market: 'BCBA', side: 'buy', orderType: 'market', quantity: '10', term: 'T1', dueDate: '2026-12-01', ...over,
});
const ars = async () => (await api.getBalances('AR')).find((b) => b.currency === 'ARS')!;
const later = (ms: number) => db.settle(Date.now() + ms);

beforeEach(() => {
  db.reset();
  useSim.setState({ latency: 'fast', failRate: 0, market: 'open', rejectOrders: false, marketSource: 'sim' });
});

describe('órdenes', () => {
  it('una compra reserva saldo y al ejecutarse actualiza tenencia, saldo y movimientos', async () => {
    const before = await ars();
    const res = await api.createOrder(draft(), 'k-1');
    expect(res.status).toBe('iniciada');
    const mid = await ars();
    expect(Number(mid.available)).toBeLessThan(Number(before.available));
    expect(Number(mid.committed)).toBeGreaterThan(Number(before.committed));
    expect(Number(mid.total)).toBeCloseTo(Number(before.total), 2); // reservar no cambia el total

    later(6000);
    const ops = await api.listOperations();
    expect(ops.find((o) => o.id === `#${res.orderId}`)?.status).toBe('ejecutada');
    const pos = await api.getPositions('AR', 'ARS');
    expect(pos.positions.find((p) => p.instrument.symbol === 'GGAL')?.quantity).toBe('130');
    expect((await api.getLedger())[0].type).toBe('compra');
  });

  it('es idempotente: la misma clave no duplica la orden ni reserva dos veces', async () => {
    const a = await api.createOrder(draft(), 'same');
    const afterFirst = await ars();
    const b = await api.createOrder(draft(), 'same');
    expect(b.orderId).toBe(a.orderId);
    expect((await ars()).committed).toBe(afterFirst.committed);
  });

  it('rechaza una compra sin saldo suficiente con mensaje claro', async () => {
    await expect(api.createOrder(draft({ quantity: '1000' }), 'k-2')).rejects.toMatchObject({ code: 'insufficient_funds' });
  });

  it('rechaza vender más de lo disponible', async () => {
    await expect(api.createOrder(draft({ side: 'sell', quantity: '999' }), 'k-3')).rejects.toMatchObject({ code: 'insufficient_units' });
  });

  it('vender reserva las unidades y al ejecutarse acredita el saldo', async () => {
    const before = await ars();
    await api.createOrder(draft({ side: 'sell', quantity: '20' }), 'k-4');
    const pos = (await api.getPositions('AR', 'ARS')).positions.find((p) => p.instrument.symbol === 'GGAL')!;
    expect(pos.available).toBe('100'); // 120 - 20 comprometidas
    later(6000);
    expect(Number((await ars()).available)).toBeGreaterThan(Number(before.available));
  });

  it('una orden límite por debajo del mercado queda pendiente y se puede cancelar liberando el saldo', async () => {
    const pending = (await api.listOperations({ status: ['iniciada'] })).find((o) => o.symbol === 'PAMP')!;
    expect(pending).toBeDefined();
    later(10_000);
    expect((await api.listOperations()).find((o) => o.id === pending.id)?.status).toBe('iniciada');
    const before = await ars();
    const cancelled = await api.cancelOperation(pending.id);
    expect(cancelled.status).toBe('cancelada');
    const after = await ars();
    expect(Number(after.committed)).toBeLessThan(Number(before.committed));
    expect(Number(after.available)).toBeGreaterThan(Number(before.available));
  });

  it('no se puede cancelar una orden ya ejecutada', async () => {
    const res = await api.createOrder(draft({ quantity: '1' }), 'k-5');
    later(6000);
    await expect(api.cancelOperation(`#${res.orderId}`)).rejects.toMatchObject({ code: 'not_cancellable' });
  });

  it('con el mercado cerrado la orden espera y se ejecuta al abrir', async () => {
    useSim.setState({ market: 'closed' });
    const res = await api.createOrder(draft({ quantity: '1' }), 'k-6');
    expect(res.messages[0]?.code).toBe('market_closed');
    later(20_000);
    expect((await api.listOperations()).find((o) => o.id === `#${res.orderId}`)?.status).toBe('iniciada');
    useSim.setState({ market: 'open' });
    later(30_000);
    expect((await api.listOperations()).find((o) => o.id === `#${res.orderId}`)?.status).toBe('ejecutada');
  });

  it('si el broker rechaza, libera la reserva y deja el motivo', async () => {
    useSim.setState({ rejectOrders: true });
    const before = await ars();
    const res = await api.createOrder(draft({ quantity: '1' }), 'k-7');
    later(6000);
    const op = (await api.listOperations()).find((o) => o.id === `#${res.orderId}`)!;
    expect(op.status).toBe('rechazada');
    expect(op.note).toMatch(/rechaz/i);
    expect((await ars()).committed).toBe(before.committed); // la reserva se liberó por completo
    expect(Number((await ars()).available)).toBeCloseTo(Number(before.available), 2);
  });
});

describe('cauciones', () => {
  it('coloca, vence y devuelve capital más resultado neto', async () => {
    const before = await ars();
    const op = await api.createRepo({ amount: '50000', days: 1, currency: 'ARS' }, 'r-1');
    expect(op.status).toBe('iniciada');
    later(6000);
    expect((await api.listOperations()).find((o) => o.id === op.id)?.status).toBe('colocada');
    later(6000 + 3000 + 100); // 1 día simulado = 3 s
    expect((await api.listOperations()).find((o) => o.id === op.id)?.status).toBe('vencida');
    expect(Number((await ars()).available)).toBeGreaterThan(Number(before.available));
  });

  it('valida mínimo y saldo', async () => {
    await expect(api.createRepo({ amount: '10', days: 7, currency: 'ARS' }, 'r-2')).rejects.toMatchObject({ code: 'below_minimum' });
    await expect(api.createRepo({ amount: '99999999', days: 7, currency: 'ARS' }, 'r-3')).rejects.toMatchObject({ code: 'insufficient_funds' });
  });
});

describe('fondos y dólar MEP', () => {
  it('suscribe un fondo y suma cuotapartes', async () => {
    const op = await api.submitFundOrder({ fundId: 'ALFA-LIQ', kind: 'subscribe', amount: '10000' }, 'f-1');
    later(20_000);
    expect((await api.listOperations()).find((o) => o.id === op.id)?.status).toBe('ejecutada');
    const funds = await api.listFunds();
    expect(Number(funds.find((f) => f.id === 'ALFA-LIQ')!.held)).toBeGreaterThan(8200.5);
  });

  it('valida mínimo y tenencia del fondo', async () => {
    await expect(api.validateFundOrder({ fundId: 'GAMA-ACC', kind: 'subscribe', amount: '100' })).rejects.toMatchObject({ code: 'below_minimum' });
    await expect(api.validateFundOrder({ fundId: 'BETA-RF', kind: 'redeem', amount: '5' })).rejects.toMatchObject({ code: 'insufficient_units' });
  });

  it('compra dólares MEP: baja pesos y suben dólares', async () => {
    const usdBefore = (await api.getBalances('AR')).find((b) => b.currency === 'USD')!;
    const op = await api.submitMep({ direction: 'buy-usd', amount: '100000' }, 'm-1');
    later(6000);
    expect((await api.listOperations()).find((o) => o.id === op.id)?.status).toBe('ejecutada');
    const usdAfter = (await api.getBalances('AR')).find((b) => b.currency === 'USD')!;
    expect(Number(usdAfter.available)).toBeGreaterThan(Number(usdBefore.available));
  });
});

describe('favoritos y red', () => {
  it('crea, valida duplicados y agrega activos', async () => {
    const w = await api.createWatchlist('Dividendos');
    await expect(api.createWatchlist('dividendos')).rejects.toMatchObject({ code: 'duplicate' });
    const w2 = await api.addToWatchlist(w.id, 'KO');
    expect(w2.items.map((i) => i.symbol)).toEqual(['KO']);
  });

  it('con la red caída todas las llamadas fallan con un error uniforme', async () => {
    useSim.setState({ failRate: 1 });
    await expect(api.getBalances('AR')).rejects.toMatchObject({ code: 'network' });
  });
});
