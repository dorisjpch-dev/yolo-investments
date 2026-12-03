import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import type { FundOrderDraft } from '@/api';
import { AmountText, Banner, Button, Card, ChangeBadge, ErrorState, FooterBar, Header, Screen, SegmentedTabs, Skeleton, Text, TextField } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useFunds } from '@/features/queries';
import { useDebounced } from '@/lib/useDebounced';
import { messageOf, traceOf } from '@/lib/errors';
import { confirmIdentity } from '@/lib/biometrics';
import { showResult } from '@/lib/result';
import { useIdempotencyKey } from '@/lib/uuid';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney } from '@/domain/money';

export default function FondoDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const funds = useFunds();
  const fund = funds.data?.find((f) => f.id === id);
  const [kind, setKind] = useState<'subscribe' | 'redeem'>('subscribe');
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const num = Number(value.replace(',', '.'));
  const draft = useMemo<FundOrderDraft | null>(() => (num > 0 ? { fundId: id, kind, amount: value.replace(',', '.').trim() } : null), [num, id, kind, value]);
  const debounced = useDebounced(draft);
  const validation = useQuery({ queryKey: ['fund-validate', debounced.value], queryFn: () => api.validateFundOrder(debounced.value!), enabled: !!debounced.value, retry: false });
  const key = useIdempotencyKey(draft);
  const ready = !!draft && !!validation.data && !debounced.settling && !validation.isFetching && !validation.error;
  const cur = fund?.currency ?? 'ARS';

  const confirm = async () => {
    if (!draft) return;
    setError(undefined);
    if (!(await confirmIdentity(kind === 'subscribe' ? 'Confirmá la suscripción' : 'Confirmá el rescate'))) return;
    setSubmitting(true);
    try {
      showResult(router, await api.submitFundOrder(draft, key));
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={fund?.name ?? 'Fondo'} subtitle={fund ? `${fund.category} · ${fund.manager}` : undefined} />
      <Screen keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 8 }}>
        {funds.error ? (
          <ErrorState message={messageOf(funds.error)} traceId={traceOf(funds.error)} onRetry={funds.refetch} />
        ) : !fund ? (
          <View style={{ paddingHorizontal: 16 }}>
            <Skeleton height={160} />
          </View>
        ) : (
          <View style={{ paddingHorizontal: 16, gap: 16 }}>
            <Card>
              <StatRow label="Valor de la cuotaparte">
                <Text variant="label">{formatMoney(fund.unitValue, cur, 4)}</Text>
              </StatRow>
              <StatRow label="Rendimiento 30 días">
                <ChangeBadge pct={fund.yield30d} />
              </StatRow>
              <StatRow label="Riesgo">
                <Text variant="label">{fund.risk}</Text>
              </StatRow>
              <StatRow label="Inversión mínima">
                <Text variant="label">{formatMoney(fund.minInvestment, cur, 0)}</Text>
              </StatRow>
              <StatRow label="Liquidación">
                <Text variant="label">{fund.settlement === 'T0' ? 'En el día' : fund.settlement === 'T1' ? 'En 24 horas' : 'En 48 horas'}</Text>
              </StatRow>
              <StatRow label="Tus cuotapartes">
                <Text variant="label">{Number(fund.held).toLocaleString('es-AR', { maximumFractionDigits: 4 })}</Text>
              </StatRow>
            </Card>

            <SegmentedTabs<'subscribe' | 'redeem'> value={kind} onChange={(k) => { setKind(k); setValue(''); }} options={[{ value: 'subscribe', label: 'Suscribir' }, { value: 'redeem', label: 'Rescatar' }]} />
            <TextField
              label={kind === 'subscribe' ? `Monto en ${cur === 'ARS' ? 'pesos' : 'dólares'}` : 'Cuotapartes a rescatar'}
              value={value}
              onChangeText={setValue}
              keyboardType="decimal-pad"
              placeholder={kind === 'subscribe' ? `Mínimo ${fund.minInvestment}` : 'Ej.: 100'}
            />

            <Card accessibilityLiveRegion="polite">
              <Text variant="title" style={{ marginBottom: 4 }}>
                Resumen
              </Text>
              {!draft ? (
                <Text variant="bodySm" color="textMuted">
                  Ingresá {kind === 'subscribe' ? 'un monto' : 'las cuotapartes'} para ver el resumen.
                </Text>
              ) : validation.error ? (
                <Text variant="bodySm" color="negative">
                  {messageOf(validation.error)}
                </Text>
              ) : !ready ? (
                <Skeleton height={64} />
              ) : (
                <>
                  <StatRow label="Cuotapartes">
                    <Text variant="label">{Number(validation.data!.units).toLocaleString('es-AR', { maximumFractionDigits: 4 })}</Text>
                  </StatRow>
                  <StatRow label={kind === 'subscribe' ? 'Vas a invertir' : 'Vas a recibir'}>
                    <AmountText value={validation.data!.amount} currency={cur} variant="title" />
                  </StatRow>
                </>
              )}
            </Card>
            {ready && validation.data!.warnings.map((w) => (
              <Banner key={w} tone="warning">
                {w}
              </Banner>
            ))}
            {error ? (
              <Text color="negative" accessibilityLiveRegion="polite">
                {error}
              </Text>
            ) : null}
          </View>
        )}
      </Screen>
      <FooterBar>
        <Button label={kind === 'subscribe' ? 'Confirmar suscripción' : 'Confirmar rescate'} large loading={submitting} disabled={!ready} hint={!draft ? 'Ingresá un valor.' : 'Revisá el resumen.'} onPress={confirm} />
      </FooterBar>
    </KeyboardAvoidingView>
  );
}
