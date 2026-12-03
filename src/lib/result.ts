import type { useRouter } from 'expo-router';
import type { Operation } from '@/api';

/** Lleva a la pantalla de resultado común (órdenes, cauciones, fondos y dólar MEP). */
export function showResult(router: ReturnType<typeof useRouter>, op: { id: string; kind: Operation['kind']; title: string; total: string; currency: string; status: string; note?: string }) {
  router.replace({ pathname: '/order/result', params: { id: op.id.replace('#', ''), kind: op.kind, title: op.title, total: op.total, currency: op.currency, status: op.status, note: op.note ?? '' } });
}
