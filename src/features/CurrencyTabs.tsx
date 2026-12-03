import { SegmentedTabs } from '@/ui';
import { usePrefs } from '@/lib/prefs';
import type { Currency } from '@/domain/money';

/** Selector global Pesos/Dólares: la elección persiste en todas las pantallas. */
export function CurrencyTabs() {
  const value = usePrefs((s) => s.valuationCurrency);
  const set = usePrefs((s) => s.setValuationCurrency);
  return (
    <SegmentedTabs<Currency>
      value={value === 'ARS' ? 'ARS' : 'USD'}
      onChange={set}
      options={[
        { value: 'ARS', label: 'Pesos' },
        { value: 'USD', label: 'Dólares' },
      ]}
    />
  );
}
