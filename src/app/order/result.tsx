import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { AmountText, Banner, Button, Card, Text } from '@/ui';
import { StatRow } from '@/features/StatRow';
import { useTheme } from '@/theme/ThemeProvider';
import type { Currency } from '@/domain/money';

const HEADLINE: Record<string, string> = {
  orden: '¡Orden enviada!',
  caucion: '¡Caución en marcha!',
  fci: '¡Pedido enviado!',
  mep: '¡Pedido enviado!',
};

export default function OperationResult() {
  const p = useLocalSearchParams<{ id: string; kind: string; title: string; total: string; currency: Currency; status: string; note?: string }>();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const failed = p.status === 'rechazada';
  const tone = failed ? colors.negative : colors.positive;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ backgroundColor: tone, paddingTop: insets.top + 32, alignItems: 'center', gap: 8, paddingBottom: 24 }} accessibilityLiveRegion="polite">
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}>
          {failed ? <X size={32} color={tone} strokeWidth={3} /> : <Check size={32} color={tone} strokeWidth={3} />}
        </View>
        <Text variant="heading" style={{ color: '#FFFFFF' }} accessibilityRole="header">
          {failed ? 'No pudimos enviarla' : HEADLINE[p.kind ?? 'orden'] ?? '¡Listo!'}
        </Text>
        <Text style={{ color: '#FFFFFF' }} align="center">
          {failed ? 'Revisá el motivo y probá de nuevo.' : 'Podés seguir su estado en Movimientos.'}
        </Text>
      </View>
      <Svg height={32} width="100%" viewBox="0 0 100 32" preserveAspectRatio="none" style={{ marginTop: -1 }}>
        <Path d="M0 0 H100 Q50 64 0 0 Z" fill={tone} />
      </Svg>

      <View style={{ paddingHorizontal: 16, gap: 16, marginTop: 8 }}>
        <Text variant="heading">{p.title}</Text>
        <Card>
          <StatRow label="Monto estimado">
            <AmountText value={p.total ?? '0'} currency={p.currency ?? 'ARS'} variant="body" />
          </StatRow>
          <StatRow label="Número de operación">
            <Text variant="label" selectable>
              #{p.id}
            </Text>
          </StatRow>
          <StatRow label="Estado">
            <Text variant="label">{failed ? 'Rechazada' : 'Pendiente'}</Text>
          </StatRow>
        </Card>
        {p.note ? <Banner tone="warning">{p.note}</Banner> : null}
        <Text variant="caption" color="textSubtle">
          La operación se ejecuta a través de tu broker, que es quien la liquida y la custodia.
        </Text>
      </View>

      <View style={{ flex: 1 }} />
      <View style={{ padding: 16, paddingBottom: insets.bottom + 16, gap: 12 }}>
        <Button label="Ver en Movimientos" large onPress={() => router.replace('/movimientos')} />
        <Button label="Seguir invirtiendo" variant="ghost" large onPress={() => router.replace('/mercado')} />
      </View>
    </View>
  );
}
