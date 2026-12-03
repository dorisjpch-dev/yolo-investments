import { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Decimal } from 'decimal.js';
import { AmountText, Banner, Button, Card, Header, Screen, SegmentedTabs, Skeleton, Text, TextField } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useOrderEstimate } from '@/features/useOrderEstimate';
import { useBalances, usePositions, useQuote } from '@/features/queries';
import { api } from '@/api';
import type { OrderDraft, OrderType, Side, Term } from '@/api';
import { confirmIdentity } from '@/lib/biometrics';
import { useIdempotencyKey } from '@/lib/uuid';
import { showResult } from '@/lib/result';
import { messageOf, traceOf } from '@/lib/errors';
import { useTheme } from '@/theme/ThemeProvider';
import { formatMoney } from '@/domain/money';

type By = 'quantity' | 'notional';

const isPositive = (v: string) => {
  try {
    return new Decimal(v.replace(',', '.')).gt(0);
  } catch {
    return false;
  }
};
const clean = (v: string) => v.replace(',', '.').trim();

export default function OrderTicket() {
  const { symbol, side: sideParam } = useLocalSearchParams<{ symbol: string; side?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const quote = useQuote(symbol);

  const [side, setSide] = useState<Side>(sideParam === 'sell' ? 'sell' : 'buy');
  const [orderType, setOrderType] = useState<OrderType>('market');
  const [by, setBy] = useState<By>('quantity');
  const [amount, setAmount] = useState('');
  const [limit, setLimit] = useState('');
  const [term, setTerm] = useState<Term>('T1');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();
  // Una sola clave por intento: si el usuario reintenta tras un corte, el broker no duplica la orden.

  const draft = useMemo<OrderDraft | null>(() => {
    if (!isPositive(amount)) return null;
    if (orderType === 'limit' && !isPositive(limit)) return null;
    return {
      symbol,
      market: 'BCBA',
      side,
      orderType,
      term,
      dueDate: new Date().toISOString().slice(0, 10),
      ...(by === 'quantity' ? { quantity: clean(amount) } : { notional: clean(amount) }),
      ...(orderType === 'limit' ? { limitPrice: clean(limit) } : {}),
    };
  }, [symbol, side, orderType, by, amount, limit, term]);

  const key = useIdempotencyKey(draft);
  const estimate = useOrderEstimate(draft);
  const currency = quote.data?.instrument.currency ?? 'ARS';
  const balances = useBalances();
  const positions = usePositions('ARS');

  // Aviso previo: no dejamos confirmar algo que el broker va a rechazar por falta de saldo o de unidades.
  const shortfall = (() => {
    if (!estimate.data || estimate.settling) return undefined;
    if (side === 'buy') {
      const avail = balances.data?.find((b) => b.currency === (currency === 'ARS' ? 'ARS' : 'USD'))?.available;
      if (avail && Number(estimate.data.total) > Number(avail)) return `Saldo insuficiente: te faltan ${formatMoney(String(Number(estimate.data.total) - Number(avail)), currency)}.`;
    } else if (by === 'quantity') {
      const free = positions.data?.positions.find((p) => p.instrument.symbol === symbol)?.available;
      if (Number(amount.replace(',', '.')) > Number(free ?? 0)) return `Solo podés vender hasta ${free ?? 0} unidades.`;
    }
    return undefined;
  })();
  const ready = !!draft && !!estimate.data && !estimate.settling && !estimate.isFetching && !shortfall;
  const missing = shortfall ?? (!draft ? (!isPositive(amount) ? 'Ingresá una cantidad o un monto.' : 'Ingresá el precio límite.') : undefined);

  const confirm = async () => {
    if (!draft || !estimate.data) return;
    setError(undefined);
    if (!(await confirmIdentity('Confirmá la orden'))) return;
    setSubmitting(true);
    try {
      const res = await api.createOrder(draft, key);
      showResult(router, { id: res.orderId, kind: 'orden', title: `${side === 'buy' ? 'Compra' : 'Venta'} ${symbol}`, total: estimate.data.total, currency, status: res.status, note: res.messages[0]?.message });
    } catch (e) {
      setError(`${messageOf(e, 'No pudimos enviar la orden. Revisá tu conexión y probá de nuevo.')}${traceOf(e) ? ` (código ${traceOf(e)})` : ''}`);
    } finally {
      setSubmitting(false);
    }
  };

  const buy = side === 'buy';
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title={`${buy ? 'Comprar' : 'Vender'} ${symbol}`} subtitle={quote.data?.instrument.name} />
      <Screen keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 8 }}>
        <View style={{ paddingHorizontal: 16, gap: 16 }}>
          {quote.data && !quote.data.marketOpen ? <Banner tone="warning">El mercado está cerrado: tu orden queda pendiente y se procesa cuando abra.</Banner> : null}
          <SegmentedTabs<Side> value={side} onChange={setSide} options={[{ value: 'buy', label: 'Comprar' }, { value: 'sell', label: 'Vender' }]} />

          <Card>
            <Text variant="caption" color="textMuted">
              Último precio
            </Text>
            {quote.data ? <AmountText value={quote.data.last} currency={currency} variant="amount" /> : <Skeleton width={160} height={32} />}
          </Card>

          <SegmentedTabs<OrderType> variant="chip" inset={0} value={orderType} onChange={setOrderType} options={[{ value: 'market', label: 'A mercado' }, { value: 'limit', label: 'Con precio límite' }]} />
          <SegmentedTabs<By> variant="chip" inset={0} value={by} onChange={(v) => { setBy(v); setAmount(''); }} options={[{ value: 'quantity', label: 'Por cantidad' }, { value: 'notional', label: 'Por monto' }]} />

          <TextField
            label={by === 'quantity' ? 'Cantidad' : `Monto en ${currency === 'ARS' ? 'pesos' : 'dólares'}`}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder={by === 'quantity' ? 'Ej.: 10' : 'Ej.: 50000'}
          />
          {orderType === 'limit' ? <TextField label="Precio límite" value={limit} onChangeText={setLimit} keyboardType="decimal-pad" placeholder="Ej.: 5800" /> : null}

          <SegmentedTabs<Term> variant="chip" inset={0} value={term} onChange={setTerm} options={[{ value: 'T0', label: 'En el día' }, { value: 'T1', label: 'En 24 horas' }]} />

          <Card accessibilityLiveRegion="polite">
            <Text variant="title" style={{ marginBottom: 4 }}>
              Costo estimado
            </Text>
            {!draft ? (
              <Text variant="bodySm" color="textMuted">
                Completá los datos para ver cuánto te cuesta antes de confirmar.
              </Text>
            ) : estimate.error ? (
              <Text variant="bodySm" color="negative">
                No pudimos calcular el costo. Probá de nuevo.
              </Text>
            ) : !ready ? (
              <View style={{ gap: 8 }}>
                <Skeleton height={20} />
                <Skeleton height={20} />
                <Skeleton height={28} />
              </View>
            ) : (
              <>
                <StatRow label="Operación">
                  <Text variant="label">{formatMoney(estimate.data!.gross, currency)}</Text>
                </StatRow>
                <StatRow label="Comisión">
                  <Text variant="label">{formatMoney(estimate.data!.fees, currency)}</Text>
                </StatRow>
                <StatRow label="Derechos de mercado">
                  <Text variant="label">{formatMoney(estimate.data!.rights, currency)}</Text>
                </StatRow>
                <View style={{ height: 1, backgroundColor: colors.border, marginVertical: 8 }} />
                <StatRow label={buy ? 'Total a pagar' : 'Total a recibir'}>
                  <AmountText value={estimate.data!.total} currency={currency} variant="title" />
                </StatRow>
              </>
            )}
          </Card>

          {shortfall ? <Banner tone="warning">{shortfall}</Banner> : null}
          {error ? (
            <Text color="negative" accessibilityLiveRegion="polite">
              {error}
            </Text>
          ) : null}
        </View>
      </Screen>
      <View style={{ padding: 16, paddingBottom: insets.bottom + 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface }}>
        <Button label={buy ? 'Confirmar compra' : 'Confirmar venta'} large variant={buy ? 'primary' : 'brand'} loading={submitting} disabled={!ready} hint={missing ?? 'Esperá a que calculemos el costo.'} onPress={confirm} />
      </View>
    </KeyboardAvoidingView>
  );
}
