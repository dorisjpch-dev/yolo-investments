import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeftRight, Home, PieChart, TrendingUp, Wallet } from 'lucide-react-native';
import { elevation, size } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useOperarSheet } from '@/lib/operarSheet';
import { Text } from './Text';

const ICONS = { index: Home, mercado: TrendingUp, cartera: PieChart, dinero: Wallet } as const;
const LABELS = { index: 'Inicio', mercado: 'Mercado', cartera: 'Cartera', dinero: 'Dinero' } as const;
type RouteName = keyof typeof ICONS;

/** 4 destinos con etiquetas cortas + acción central "Operar". Las etiquetas nunca se recortan. */
export function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const item = (routeName: RouteName) => {
    const index = state.routes.findIndex((r) => r.name === routeName);
    const focused = state.index === index;
    const Icon = ICONS[routeName];
    const color = focused ? colors.accent : colors.textMuted;
    return (
      <Pressable
        key={routeName}
        accessibilityRole="tab"
        accessibilityLabel={LABELS[routeName]}
        accessibilityState={{ selected: focused }}
        onPress={() => {
          if (!focused) navigateToTab(state.routes[index].key);
        }}
        style={styles.item}
      >
        <Icon size={24} color={color} strokeWidth={focused ? 2.6 : 2} />
        <Text variant="caption" style={{ color, fontWeight: focused ? '700' : '500', fontSize: 11, lineHeight: 14 }} numberOfLines={1}>
          {LABELS[routeName]}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.bar, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: insets.bottom, height: size.tabbar + insets.bottom }]} accessibilityRole="tablist">
      {item('index')}
      {item('mercado')}
      <View style={styles.centerSlot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Operar"
          accessibilityHint="Abre las acciones de compra y venta"
          onPress={() => useOperarSheet.getState().setOpen(true)}
          style={({ pressed }) => [styles.center, { backgroundColor: colors.brandDeep, opacity: pressed ? 0.9 : 1, borderColor: colors.surface }, elevation.card]}
        >
          <ArrowLeftRight size={26} color={colors.onBrandDeep} />
        </Pressable>
        <Text variant="caption" color="textMuted" style={{ fontSize: 11, lineHeight: 14, fontWeight: '600' }}>
          Operar
        </Text>
      </View>
      {item('cartera')}
      {item('dinero')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 1, alignItems: 'flex-start', paddingTop: 8 },
  item: { flex: 1, alignItems: 'center', gap: 2, minHeight: 48 },
  centerSlot: { flex: 1, alignItems: 'center', gap: 2, marginTop: -22 },
  center: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 4 },
});
