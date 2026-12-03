import { useState } from 'react';
import { View } from 'react-native';
import { Search } from 'lucide-react-native';
import { AmountText, Button, Card, ChangeBadge, DonutChart, Header, PositionRow, QuoteRow, Screen, SegmentedTabs, Skeleton, Sparkline, Text, TextField, EmptyState } from '@/ui';
import { usePrefs } from '@/lib/prefs';
import { useTheme } from '@/theme/ThemeProvider';
import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';

// Galería de componentes: verificación visual del sistema de diseño en claro y oscuro.
export default function DesignGallery() {
  const { colors } = useTheme();
  const mode = usePrefs((s) => s.themeMode);
  const setMode = usePrefs((s) => s.setThemeMode);
  const [tab, setTab] = useState<'ARS' | 'USD'>('ARS');
  const [chip, setChip] = useState('todos');
  const { data } = useQuery({ queryKey: ['gallery'], queryFn: () => api.listMarket({}) });
  const pos = useQuery({ queryKey: ['gallery-pos'], queryFn: () => api.getPositions('AR', 'ARS') });
  const q = data?.[0];

  const section = (title: string) => <Text variant="title" style={{ paddingHorizontal: 16, marginTop: 8 }}>{title}</Text>;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Galería de componentes" subtitle="Sistema de diseño de yolo-investments" />
      <Screen contentContainerStyle={{ paddingTop: 8 }}>
        <SegmentedTabs variant="chip" value={mode} onChange={setMode} options={[{ value: 'light', label: 'Claro' }, { value: 'dark', label: 'Oscuro' }, { value: 'system', label: 'Sistema' }]} />

        {section('Botones')}
        <View style={{ paddingHorizontal: 16, gap: 8 }}>
          <Button label="Primario" large />
          <Button label="Marca" variant="brand" large />
          <Button label="Secundario" variant="secondary" />
          <Button label="Contorno" variant="ghost" />
          <Button label="Deshabilitado" disabled hint="Completá los datos" />
          <Button label="Cargando" loading />
          <Button label="Destructivo" variant="destructive" />
        </View>

        {section('Campos')}
        <View style={{ paddingHorizontal: 16, gap: 12 }}>
          <TextField label="Buscar" placeholder="Símbolo o nombre" leading={<Search size={16} color={colors.text} />} />
          <TextField label="Con error" defaultValue="abc" error="Revisá este dato." />
        </View>

        {section('Pestañas')}
        <SegmentedTabs value={tab} onChange={setTab} options={[{ value: 'ARS', label: 'Pesos' }, { value: 'USD', label: 'Dólares' }]} />
        <SegmentedTabs variant="chip" value={chip} onChange={setChip} options={[{ value: 'todos', label: 'Todos' }, { value: 'acc', label: 'Acciones' }, { value: 'ced', label: 'CEDEARs' }, { value: 'bon', label: 'Bonos' }]} />

        {section('Montos y variación')}
        <View style={{ paddingHorizontal: 16 }}>
          <Card style={{ gap: 8 }}>
            <AmountText value="16201310.97" currency="ARS" variant="amountHero" />
            <AmountText value="20000.35" currency="ARS" variant="amount" />
            <AmountText value="1234.5" currency="USD" variant="body" />
            <AmountText value="16201310.97" currency="ARS" variant="amount" hidden />
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <ChangeBadge pct="11.72" />
              <ChangeBadge pct="-0.91" />
              <ChangeBadge pct="0" />
            </View>
          </Card>
        </View>

        {section('Filas')}
        {q ? <QuoteRow quote={q} onPress={() => {}} /> : <Skeleton height={64} />}
        {pos.data ? <PositionRow position={pos.data.positions[0]} currency="ARS" hidden={false} onPress={() => {}} /> : null}

        {section('Gráficos')}
        <View style={{ paddingHorizontal: 16 }}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <DonutChart label="Ejemplo de distribución" size={120} stroke={16} slices={[{ key: 'a', value: 50, color: colors.chart1 }, { key: 'b', value: 25, color: colors.chart2 }, { key: 'c', value: 15, color: colors.chart3 }, { key: 'd', value: 10, color: colors.chart4 }]} />
            {q ? <Sparkline data={q.intraday} changePct={q.changePct} width={140} height={60} /> : null}
          </Card>
        </View>

        {section('Estados')}
        <EmptyState title="Todavía no tenés inversiones" body="Cuando compres tu primer activo, lo vas a ver acá." action="Explorar el mercado" onAction={() => {}} />
      </Screen>
    </View>
  );
}
