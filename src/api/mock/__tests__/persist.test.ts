import { Decimal } from 'decimal.js';
import { decode, encode } from '../persist';

describe('persistencia del simulador', () => {
  it('conserva los decimales exactos al guardar y leer', () => {
    const state = { cash: new Decimal('250000.35'), nested: { qty: [new Decimal('0.1'), new Decimal('3')] }, label: 'GGAL' };
    const back = decode<typeof state>(encode(state));
    expect(back.cash).toBeInstanceOf(Decimal);
    expect(back.cash.toFixed(2)).toBe('250000.35');
    expect(back.nested.qty[0].plus('0.2').toString()).toBe('0.3');
    expect(back.label).toBe('GGAL');
  });
});
