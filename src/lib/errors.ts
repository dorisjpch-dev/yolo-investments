import { ApiError } from '@/api';

export const messageOf = (e: unknown, fallback = 'Algo salió mal. Probá de nuevo.') => (e instanceof ApiError ? e.message : fallback);
export const traceOf = (e: unknown) => (e instanceof ApiError ? e.traceId : undefined);
