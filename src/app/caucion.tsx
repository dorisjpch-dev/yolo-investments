import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { Decimal } from 'decimal.js';
import { api } from '@/api';
import type { RepoDraft } from '@/api';
import { AmountText, Banner, Button, Card, FooterBar, Header, Screen, SegmentedTabs, Skeleton, Text, TextField } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useBalances, useRepoTerms } from '@/features/queries';
import { useDebounced } from '@/lib/useDebounced';
import { messageOf } from '@/lib/errors';
import { confirmIdentity } from '@/lib/biometrics';
import { showResult } from '@/lib/result';
import { useIdempotencyKey } from '@/lib/uuid';
import { useTheme } from '@/theme/ThemeProvider';
import { formatPercent } from '@/domain/money';

export default function Caucion() {
  const { colors } = useTheme();
  const router = useRouter();
  const [cur, setCur] = useState<'ARS' | 'USD'>('ARS');
  const [days, setDays] = useState(7);
  const [amount, setAmount] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  const terms = useRepoTerms(cur);
  const balances = useBalances();
  const available = balances.data?.find((b) => b.currency === cur)?.available;

  const valid = (() => {
    try {
      return new Decimal(amount.replace(',', '.')).gt(0);
    } catch {
      return false;
    }
  })();
  const draft = useMemo<RepoDraft | null>(() => (valid ? { amount: amount.replace(',', '.').trim(), days, currency: cur } : null), [valid, amount, days, cur]);
  const debounced = useDebounced(draft);
  const estimate = useQuery({ queryKey: ['repo-estimate', debounced.value], queryFn: () => api.estimateRepo(debounced.value!), enabled: !!debounced.value });
  const key = useIdempotencyKey(draft);
  const ready = !!draft && !!estimate.data && !debounced.settling && !estimate.isFetching;
  const sym = cur === 'ARS' ? 'AR$' : 'US$';

  const confirm = async () => {
    if (!draft) return;
    setError(undefined);
    if (!(await confirmIdentity('Confirmá la caución'))) return;
    setSubmitting(true);
    try {
      const op = await api.createRepo(draft, key);
      showResult(router, op);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Cauciones" subtitle="Prestá tu plata a plazo fijo" />
      <Screen keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 8 }}>
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          <Banner>Una caución es un préstamo a muy corto plazo con garantía. Cobrás una tasa fija y recuperás tu capital al vencimiento.</Banner>
          <SegmentedTabs<'ARS' | 'USD'> value={cur} onChange={(c) => { setCur(c); setAmount(''); }} options={[{ value: 'ARS', label: 'Pesos' }, { value: 'USD', label: 'Dólares' }]} />

          <Text variant="label">Plazo</Text>
          {terms.isLoading || !terms.data ? (
            <Skeleton height={64} />
          ) : (
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              {terms.data.map((t) => {
                const on = t.days === days;
                return (
                  <Card key={t.days} padded={false} onPress={() => setDays(t.days)} accessibilityLabel={`${t.days} ${t.days === 1 ? 'día' : 'días'}, tasa ${formatPercent(t.tna)} anual`} style={{ width: '48.5%', borderColor: on ? colors.accent : colors.border, borderWidth: on ? 2 : 1 }}>
                    <View style={{ padding: 12 }}>
                      <Text variant="title">{t.days} {t.days === 1 ? 'día' : 'días'}</Text>
                      <Text variant="caption" color="textMuted">
                        TNA {formatPercent(t.tna)}
                      </Text>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}

          <TextField label={`Monto en ${cur === 'ARS' ? 'pesos' : 'dólares'}`} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder={cur === 'ARS' ? 'Mínimo 1.000' : 'Mínimo 100'} />
          {available ? (
            <Text variant="caption" color="textMuted">
              Disponible: {sym} {Number(available).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </Text>
          ) : null}

          <Card accessibilityLiveRegion="polite">
            <Text variant="title" style={{ marginBottom: 4 }}>
              Lo que vas a cobrar
            </Text>
            {!draft ? (
              <Text variant="bodySm" color="textMuted">
                Ingresá un monto para ver cuánto ganás al vencimiento.
              </Text>
            ) : estimate.error ? (
              <Text variant="bodySm" color="negative">
                {messageOf(estimate.error)}
              </Text>
            ) : !ready ? (
              <View style={{ gap: 8 }}>
                <Skeleton height={20} />
                <Skeleton height={20} />
                <Skeleton height={28} />
              </View>
            ) : (
              <>
                <StatRow label="Interés bruto">
                  <AmountText value={estimate.data!.interest} currency={cur} variant="bodySm" />
                </StatRow>
                <StatRow label="Costos">
                  <AmountText value={estimate.data!.fees} currency={cur} variant="bodySm" />
                </StatRow>
                <StatRow label="Ganancia neta">
                  <AmountText value={estimate.data!.netReturn} currency={cur} variant="bodySm" color="positive" />
                </StatRow>
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
                <StatRow label={`Recibís el ${estimate.data!.dueDate.split('-').reverse().join('/')}`}>
                  <AmountText value={estimate.data!.total} currency={cur} variant="title" />
                </StatRow>
              </>
            )}
          </Card>
          {error ? (
            <Text color="negative" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </View>
      </Screen>
      <FooterBar>
        <Button label="Colocar caución" large loading={submitting} disabled={!ready} hint={!draft ? 'Ingresá un monto.' : 'Esperá a que calculemos tu ganancia.'} onPress={confirm} />
      </FooterBar>
    </KeyboardAvoidingView>
  );
}
