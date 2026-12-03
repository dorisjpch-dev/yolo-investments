import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import type { MepDraft } from '@/api';
import { AmountText, Banner, Button, Card, ErrorState, FooterBar, Header, Screen, SegmentedTabs, Skeleton, Text, TextField } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useMep } from '@/features/queries';
import { useDebounced } from '@/lib/useDebounced';
import { messageOf, traceOf } from '@/lib/errors';
import { confirmIdentity } from '@/lib/biometrics';
import { showResult } from '@/lib/result';
import { useIdempotencyKey } from '@/lib/uuid';
import { useTheme } from '@/theme/ThemeProvider';

type Dir = MepDraft['direction'];

export default function DolarMep() {
  const { colors } = useTheme();
  const router = useRouter();
  const mep = useMep();
  const [dir, setDir] = useState<Dir>('buy-usd');
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const buy = dir === 'buy-usd';
  const num = Number(amount.replace(',', '.'));
  const draft = useMemo<MepDraft | null>(() => (num > 0 ? { direction: dir, amount: amount.replace(',', '.').trim() } : null), [num, dir, amount]);
  const debounced = useDebounced(draft);
  const estimate = useQuery({ queryKey: ['mep-estimate', debounced.value], queryFn: () => api.estimateMep(debounced.value!), enabled: !!debounced.value, retry: false });
  const key = useIdempotencyKey(draft);
  const ready = !!draft && !!estimate.data && !debounced.settling && !estimate.isFetching;

  const confirm = async () => {
    if (!draft) return;
    setError(undefined);
    if (!(await confirmIdentity('Confirmá la operación'))) return;
    setSubmitting(true);
    try {
      showResult(router, await api.submitMep(draft, key));
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Dólar MEP" subtitle="Pasá de pesos a dólares con bonos" />
      <Screen keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 8 }}>
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          {mep.error ? (
            <ErrorState message={messageOf(mep.error)} traceId={traceOf(mep.error)} onRetry={mep.refetch} />
          ) : (
            <Card>
              <Text variant="caption" color="textMuted">
                Cotización actual
              </Text>
              {mep.data ? <AmountText value={mep.data.rate} currency="ARS" variant="amountHero" /> : <Skeleton width={200} height={40} />}
              <Text variant="caption" color="textSubtle">
                Sale de comprar {mep.data?.buySymbol ?? 'AL30'} en pesos y venderlo en dólares ({mep.data?.sellSymbol ?? 'AL30D'}).
              </Text>
            </Card>
          )}

          <SegmentedTabs<Dir> value={dir} onChange={(d) => { setDir(d); setAmount(''); }} options={[{ value: 'buy-usd', label: 'Comprar dólares' }, { value: 'sell-usd', label: 'Vender dólares' }]} />
          <TextField label={buy ? 'Pesos que querés usar' : 'Dólares que querés vender'} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={buy ? 'Ej.: 100000' : 'Ej.: 100'} />

          <Card accessibilityLiveRegion="polite">
            <Text variant="title" style={{ marginBottom: 4 }}>
              Resumen
            </Text>
            {!draft ? (
              <Text variant="bodySm" color="textMuted">
                Ingresá un monto para ver cuánto recibís.
              </Text>
            ) : estimate.error ? (
              <Text variant="bodySm" color="negative">
                {messageOf(estimate.error)}
              </Text>
            ) : !ready ? (
              <Skeleton height={80} />
            ) : (
              <>
                <StatRow label="Cotización aplicada">
                  <AmountText value={estimate.data!.rate} currency="ARS" variant="bodySm" />
                </StatRow>
                <StatRow label="Comisión">
                  <AmountText value={estimate.data!.fees} currency={estimate.data!.payCurrency} variant="bodySm" />
                </StatRow>
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
                <StatRow label="Vas a recibir">
                  <AmountText value={estimate.data!.receive} currency={estimate.data!.receiveCurrency} variant="title" />
                </StatRow>
              </>
            )}
          </Card>
          <Banner>La operación se hace en dos pasos con bonos y puede demorar unos minutos. El monto final depende de la cotización al ejecutarse.</Banner>
          {error ? (
            <Text color="negative" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </View>
      </Screen>
      <FooterBar>
        <Button label={buy ? 'Comprar dólares' : 'Vender dólares'} large loading={submitting} disabled={!ready} hint={!draft ? 'Ingresá un monto.' : 'Esperá el resumen.'} onPress={confirm} />
      </FooterBar>
    </KeyboardAvoidingView>
  );
}
