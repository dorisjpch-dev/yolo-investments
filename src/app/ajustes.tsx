import { View, Switch } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { Button, Card, Header, LinkRow, Screen, SegmentedTabs, Text } from '@/ui';
import { usePrefs } from '@/lib/prefs';
import { useSession } from '@/lib/session';
import { clearSession } from '@/api/tokenStore';
import { resetSimulation } from '@/api';
import { useSim, type Latency, type MarketMode, type MarketSource } from '@/api/mock/sim';
import { useTheme } from '@/theme/ThemeProvider';
import type { ThemeMode } from '@/theme/ThemeProvider';

export default function Ajustes() {
  const { colors } = useTheme();
  const router = useRouter();
  const qc = useQueryClient();
  const prefs = usePrefs();
  const sim = useSim();
  const signOut = useSession((s) => s.signOut);

  const logout = async () => {
    await clearSession();
    qc.clear();
    signOut();
  };
  const reset = () => {
    resetSimulation();
    qc.invalidateQueries();
  };

  const group = (title: string, body?: string) => (
    <View style={{ paddingHorizontal: 16, gap: 2 }}>
      <Text variant="title" accessibilityRole="header">
        {title}
      </Text>
      {body ? (
        <Text variant="caption" color="textMuted">
          {body}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Ajustes" />
      <Screen contentContainerStyle={{ paddingTop: 8 }}>
        {group('Apariencia')}
        <SegmentedTabs<ThemeMode> variant="chip" value={prefs.themeMode} onChange={prefs.setThemeMode} options={[{ value: 'system', label: 'Sistema' }, { value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }]} />

        <View style={{ paddingHorizontal: 16 }}>
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontWeight: '600' }}>
                  Ocultar montos
                </Text>
                <Text variant="caption" color="textMuted">
                  Muestra puntos en lugar de saldos y cantidades.
                </Text>
              </View>
              <Switch accessibilityLabel="Ocultar montos" value={prefs.hideBalances} onValueChange={prefs.toggleHideBalances} trackColor={{ true: colors.accent, false: colors.borderInput }} />
            </View>
          </Card>
        </View>

        {group('Datos de mercado', 'Cotizaciones públicas de BYMA (vía Data912) o un mercado simulado.')}
        <View style={{ paddingHorizontal: 16 }}>
          <SegmentedTabs<MarketSource>
            variant="chip"
            inset={0}
            value={sim.marketSource}
            onChange={(v) => {
              sim.setMarketSource(v);
              qc.invalidateQueries();
            }}
            options={[
              { value: 'real', label: 'Públicos' },
              { value: 'sim', label: 'Simulados' },
            ]}
          />
        </View>

        {group('Simulador', 'La app funciona con un broker simulado. Usá estos controles para probar casos difíciles.')}
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <Text variant="label">Velocidad de respuesta</Text>
          <SegmentedTabs<Latency> variant="chip" inset={0} value={sim.latency} onChange={sim.setLatency} options={[{ value: 'fast', label: 'Rápida' }, { value: 'normal', label: 'Normal' }, { value: 'slow', label: 'Lenta' }]} />
          <Text variant="label">Conexión</Text>
          <SegmentedTabs<'0' | '0.3' | '1'> variant="chip" inset={0} value={String(sim.failRate) as '0' | '0.3' | '1'} onChange={(v) => sim.setFailRate(Number(v) as 0 | 0.3 | 1)} options={[{ value: '0', label: 'Estable' }, { value: '0.3', label: 'Inestable' }, { value: '1', label: 'Sin conexión' }]} />
          <Text variant="label">Mercado</Text>
          <SegmentedTabs<MarketMode> variant="chip" inset={0} value={sim.market} onChange={sim.setMarket} options={[{ value: 'open', label: 'Abierto' }, { value: 'closed', label: 'Cerrado' }, { value: 'auto', label: 'Según horario' }]} />
          <Card>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <View style={{ flex: 1 }}>
                <Text variant="body" style={{ fontWeight: '600' }}>
                  El broker rechaza las órdenes
                </Text>
                <Text variant="caption" color="textMuted">
                  Las órdenes nuevas se rechazan al procesarse.
                </Text>
              </View>
              <Switch accessibilityLabel="El broker rechaza las órdenes" value={sim.rejectOrders} onValueChange={sim.setRejectOrders} trackColor={{ true: colors.accent, false: colors.borderInput }} />
            </View>
          </Card>
          <Button label="Restablecer datos de demostración" variant="secondary" onPress={reset} />
          <Text variant="caption" color="textSubtle">
            Tiempos de la demo: las órdenes se procesan en unos 5 segundos y 1 día de caución dura 3 segundos.
          </Text>
        </View>

        {group('Información')}
        <View style={{ paddingHorizontal: 16 }}>
          <Card padded={false}>
            <View style={{ paddingHorizontal: 16 }}>
              <LinkRow title="Términos de uso" onPress={() => router.push('/legal/terminos')} />
              <LinkRow title="Política de privacidad" onPress={() => router.push('/legal/privacidad')} />
              <LinkRow title="Galería de componentes" onPress={() => router.push('/design')} />
            </View>
          </Card>
        </View>

        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <Button label="Cerrar sesión" variant="destructive" large onPress={logout} />
          <Text variant="caption" color="textSubtle" align="center">
            yolo-investments 0.1.0 · versión de demostración
          </Text>
        </View>
      </Screen>
    </View>
  );
}
