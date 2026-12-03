import { View } from 'react-native';
import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TabBar } from '@/ui/TabBar';
import { OperarSheet } from '@/ui/OperarSheet';
import { useOperarSheet } from '@/lib/operarSheet';
import { size } from '@/theme/tokens';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const open = useOperarSheet((s) => s.open);
  return (
    <View style={{ flex: 1 }}>
      <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" options={{ title: 'Inicio' }} />
        <Tabs.Screen name="mercado" options={{ title: 'Mercado' }} />
        <Tabs.Screen name="cartera" options={{ title: 'Cartera' }} />
        <Tabs.Screen name="dinero" options={{ title: 'Dinero' }} />
      </Tabs>
      {open ? <OperarSheet bottomOffset={size.tabbar + insets.bottom} /> : null}
    </View>
  );
}
