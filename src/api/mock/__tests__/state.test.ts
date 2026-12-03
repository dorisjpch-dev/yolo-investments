import { api } from '@/api';
import { db, STATE_KEY } from '../db';
import { useSim } from '../sim';
import { storage } from '@/lib/storage';
import { encode, decode } from '../persist';

beforeEach(() => {
  db.reset();
  useSim.setState({ latency: 'fast', failRate: 0, market: 'open', rejectOrders: false, marketSource: 'sim' });
});

describe('estado del simulador entre sesiones', () => {
  it('guarda favoritos y órdenes, y se recupera al volver a cargar', async () => {
    const w = await api.createWatchlist('Largo plazo');
    await api.renameWatchlist(w.id, 'Dividendos');
    await api.createOrder({ symbol: 'KO', market: 'BCBA', side: 'buy', orderType: 'market', quantity: '2', term: 'T1', dueDate: '2026-12-02' }, 'persist-1');
    db.save();
    await new Promise((r) => setTimeout(r, 400));
    const saved = await storage.load(STATE_KEY);
    expect(saved).toBeTruthy();

    // Simula reinicio: estado de demo y luego restauración desde lo guardado.
    db.reset();
    expect((await api.listWatchlists()).some((x) => x.name === 'Dividendos')).toBe(false);
    db.restore(decode<ReturnType<typeof db.snapshot>>(saved!));
    const lists = await api.listWatchlists();
    expect(lists.find((x) => x.name === 'Dividendos')).toBeDefined();
    const ops = await api.listOperations();
    expect(ops.some((o) => o.symbol === 'KO')).toBe(true);
  });

  it('el estado restaurado conserva saldos exactos', () => {
    const before = db.cash.ARS.available.toFixed(2);
    const copy = decode<ReturnType<typeof db.snapshot>>(encode(db.snapshot()));
    db.reset();
    db.restore(copy);
    expect(db.cash.ARS.available.toFixed(2)).toBe(before);
  });

  it('renombrar valida el nombre vacío y los duplicados', async () => {
    const w = await api.createWatchlist('Uno');
    await expect(api.renameWatchlist(w.id, '   ')).rejects.toMatchObject({ code: 'validation' });
    expect(await api.renameWatchlist(w.id, 'Tres')).toMatchObject({ name: 'Tres' });
    await api.createWatchlist('Dos');
    await expect(api.renameWatchlist(w.id, 'dos')).rejects.toMatchObject({ code: 'duplicate' });
  });
});
