import { useMemo } from 'react';

/** UUID v4 para claves de idempotencia. Usa crypto si existe; si no, Math.random (solo necesita ser único, no secreto). */
export function uuid(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Clave de idempotencia estable mientras no cambie la operación; nueva cuando cambia. Reintentos con la misma operación la reutilizan. */
export function useIdempotencyKey(signature: unknown): string {
  const sig = JSON.stringify(signature ?? null);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => uuid(), [sig]);
}
