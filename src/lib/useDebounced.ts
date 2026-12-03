import { useEffect, useState } from 'react';

export function useDebounced<T>(value: T, ms = 400): { value: T; settling: boolean } {
  const [v, setV] = useState(value);
  const sig = JSON.stringify(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [sig, ms]); // eslint-disable-line react-hooks/exhaustive-deps
  return { value: v, settling: JSON.stringify(v) !== sig };
}
