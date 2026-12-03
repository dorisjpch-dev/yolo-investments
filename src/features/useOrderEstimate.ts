import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import type { OrderDraft } from '@/api';

/** Estimación de costos con debounce (400 ms) mientras se edita el formulario. */
export function useOrderEstimate(draft: OrderDraft | null) {
  const [debounced, setDebounced] = useState(draft);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(draft), 400);
    return () => clearTimeout(t);
  }, [JSON.stringify(draft)]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = useQuery({
    queryKey: ['estimate', debounced],
    queryFn: () => api.estimateOrder(debounced!),
    enabled: !!debounced,
  });
  return { ...query, settling: JSON.stringify(draft) !== JSON.stringify(debounced) };
}
