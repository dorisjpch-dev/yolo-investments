import { Decimal } from 'decimal.js';

// Serialización del estado del simulador. Los Decimal se guardan como texto para no perder precisión.
export function encode(value: unknown): string {
  return JSON.stringify(value, function (this: Record<string, unknown>, key: string, v: unknown) {
    const raw = this[key];
    return raw instanceof Decimal ? { __dec: raw.toString() } : v;
  });
}

export function decode<T>(text: string): T {
  return JSON.parse(text, (_k, v: unknown) => (v && typeof v === 'object' && '__dec' in v ? new Decimal((v as { __dec: string }).__dec) : v)) as T;
}
