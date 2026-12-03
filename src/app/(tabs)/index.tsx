import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Banknote, DollarSign, PiggyBank, Settings, Star } from 'lucide-react-native';
import { AmountText, Button, Card, ChangeBadge, IconButton, QuoteRow, Screen, Skeleton, Text } from '@/ui';
import { HideToggle } from '@/features/HideToggle';
import { useLiveQuotes, useMarket, useOperations, usePositions } from '@/features/queries';
import { usePrefs } from '@/lib/prefs';
import { useOperarSheet } from '@/lib/operarSheet';
import { useTheme } from '@/theme/ThemeProvider';
import type { Currency } from '@/domain/money';

export default function Inicio() {
  const router = useRouter();
  const { colors } = useTheme();
  const currency = usePrefs((s) => s.valuationCurrency);
  const hidden = usePrefs((s) => s.hideBalances);
  const positions = usePositions(currency);
  const market = useMarket(undefined, '');
  const pending = useOperations(['iniciada']);
  useLiveQuotes(market.data?.map((q) => q.instrument.symbol) ?? []);

  const shortcut = (Icon: typeof Star, label: string, to: string) => (
    <Card padded={false} onPress={() => router.push(to as never)} accessibilityLabel={label} style={{ flex: 1 }}>
      <View style={{ alignItems: 'center', gap: 6, paddingVertical: 12 }}>
        <Icon size={24} color={colors.accent} />
        <Text variant="caption" align="center" numberOfLines={1}>
          {label}
        </Text>
      </View>
    </Card>
  );

  return (
    <Screen>
      <View style={{ paddingHorizontal: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="heading" style={{ paddingLeft: 12 }}>
          Hola
        </Text>
        <View style={{ flexDirection: 'row' }}>
          <HideToggle />
          <IconButton label="Ajustes" onPress={() => router.push('/ajustes')}>
            <Settings size={22} color={colors.accent} />
          </IconButton>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <Card onPress={() => router.push('/cartera')}>
          <Text variant="bodySm" color="textMuted">
            Tu cartera hoy
          </Text>
          {positions.data ? (
            <>
              <AmountText value={positions.data.totalMarketValue} currency={positions.data.currency as Currency} variant="amount" hidden={hidden} />
              {!hidden && <ChangeBadge pct={positions.data.totalReturnPct} suffix="en total" />}
            </>
          ) : (
            <Skeleton width={180} height={32} style={{ marginTop: 8 }} />
          )}
        </Card>

        {pending.data && pending.data.length > 0 ? (
          <Card onPress={() => router.push('/movimientos')} accessibilityLabel={`Tenés ${pending.data.length} órdenes pendientes`}>
            <Text variant="title">{pending.data.length === 1 ? '1 orden pendiente' : `${pending.data.length} órdenes pendientes`}</Text>
            <Text variant="caption" color="textMuted">
              Tocá para verlas o cancelarlas.
            </Text>
          </Card>
        ) : null}

        <Button label="Comprar o vender" large onPress={() => useOperarSheet.getState().setOpen(true)} />

        <View style={{ flexDirection: 'row', gap: 8 }}>
          {shortcut(DollarSign, 'Dólar MEP', '/dolar-mep')}
          {shortcut(Banknote, 'Cauciones', '/caucion')}
          {shortcut(PiggyBank, 'Fondos', '/fondos')}
          {shortcut(Star, 'Favoritos', '/favoritos')}
        </View>
      </View>

      <Text variant="title" style={{ paddingHorizontal: 16 }}>
        Lo que más se mueve
      </Text>
      <View style={{ gap: 8 }}>
        {market.data
          ?.filter((q) => Math.abs(Number(q.changePct)) < 50) // variaciones extremas suelen ser papeles sin operaciones
          .sort((a, b) => Math.abs(Number(b.changePct)) - Math.abs(Number(a.changePct)))
          .slice(0, 3)
          .map((q) => <QuoteRow key={q.instrument.symbol} quote={q} onPress={() => router.push(`/asset/${q.instrument.symbol}`)} />)}
        {market.isLoading && <Skeleton height={64} style={{ marginHorizontal: 16, width: undefined }} />}
      </View>
    </Screen>
  );
}
