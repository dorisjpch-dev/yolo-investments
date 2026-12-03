import { Decimal } from 'decimal.js';

export type Amount = string; // decimal en texto, nunca number: evita errores de coma flotante

export type Currency = 'ARS' | 'USD' | 'MEP' | 'CCL';

const SYMBOL: Record<Currency, string> = { ARS: 'AR$', USD: 'US$', MEP: 'US$', CCL: 'US$' };

export function currencySymbol(c: Currency): string {
  return SYMBOL[c];
}

export interface AmountParts {
  negative: boolean;
  integer: string; // con separador de miles "."
  decimals: string; // siempre `places` dígitos
}

/** Parte un monto decimal en entero y decimales con formato es-AR. */
export function splitAmount(value: Amount, places = 2): AmountParts {
  const d = new Decimal(value).toDecimalPlaces(places, Decimal.ROUND_HALF_UP);
  const negative = d.isNegative() && !d.isZero();
  const [int, dec = ''] = d.abs().toFixed(places).split('.');
  return {
    negative,
    integer: int.replace(/\B(?=(\d{3})+(?!\d))/g, '.'),
    decimals: dec.padEnd(places, '0'),
  };
}

/** "AR$ 15.000,07" */
export function formatMoney(value: Amount, currency: Currency, places = 2): string {
  const p = splitAmount(value, places);
  return `${p.negative ? '-' : ''}${currencySymbol(currency)} ${p.integer}${places > 0 ? `,${p.decimals}` : ''}`;
}

/** "11,72 %" con signo explícito opcional. */
export function formatPercent(value: Amount, opts: { sign?: boolean } = {}): string {
  const d = new Decimal(value);
  const p = splitAmount(d.abs().toString(), 2);
  const sign = d.isZero() ? '' : d.isNegative() ? '-' : opts.sign ? '+' : '';
  return `${sign}${p.integer},${p.decimals} %`;
}

export type Direction = 'up' | 'down' | 'flat';

export function directionOf(value: Amount): Direction {
  const d = new Decimal(value).toDecimalPlaces(2);
  return d.isZero() ? 'flat' : d.isPositive() ? 'up' : 'down';
}

/** Texto para lectores de pantalla: "15.000 pesos con 7 centavos". */
export function spokenMoney(value: Amount, currency: Currency): string {
  const p = splitAmount(value);
  const unit = currency === 'ARS' ? 'pesos' : 'dólares';
  const cents = Number(p.decimals);
  return `${p.negative ? 'menos ' : ''}${p.integer} ${unit}${cents ? ` con ${cents} centavos` : ''}`;
}

export function spokenChange(pct: Amount): string {
  const dir = directionOf(pct);
  const p = splitAmount(new Decimal(pct).abs().toString());
  if (dir === 'flat') return 'sin cambios';
  return `${dir === 'up' ? 'sube' : 'baja'} ${p.integer},${p.decimals} por ciento`;
}
