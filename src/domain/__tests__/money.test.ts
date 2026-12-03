import { directionOf, formatMoney, formatPercent, spokenChange, spokenMoney, splitAmount } from '../money';

describe('money', () => {
  it('formatea es-AR con miles y coma', () => {
    expect(formatMoney('15000.07', 'ARS')).toBe('AR$ 15.000,07');
    expect(formatMoney('16201310.97', 'ARS')).toBe('AR$ 16.201.310,97');
    expect(formatMoney('0.5', 'USD')).toBe('US$ 0,50');
    expect(formatMoney('338710.4', 'ARS', 0)).toBe('AR$ 338.710'); // sin decimales, sin coma sobrante
  });

  it('no pierde precisión con decimales binarios problemáticos', () => {
    expect(formatMoney('0.1', 'ARS')).toBe('AR$ 0,10');
    expect(splitAmount('1.005').decimals).toBe('01'); // 1.005 -> 1.01 (half up exacto)
  });

  it('redondea half-up y maneja negativos', () => {
    expect(formatMoney('-1234.565', 'ARS')).toBe('-AR$ 1.234,57');
    expect(splitAmount('-0.001').negative).toBe(false); // -0,00 no se muestra como negativo
  });

  it('formatea porcentajes con signo', () => {
    expect(formatPercent('11.72', { sign: true })).toBe('+11,72 %');
    expect(formatPercent('-0.91')).toBe('-0,91 %');
    expect(formatPercent('0')).toBe('0,00 %');
  });

  it('dirección y texto hablado', () => {
    expect(directionOf('0.004')).toBe('flat');
    expect(directionOf('-0.91')).toBe('down');
    expect(spokenChange('1.14')).toBe('sube 1,14 por ciento');
    expect(spokenMoney('15000.07', 'ARS')).toBe('15.000 pesos con 7 centavos');
  });
});
