import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowDownLeft, ArrowUpRight, Banknote, DollarSign, PiggyBank } from 'lucide-react-native';
import type { ComponentType } from 'react';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { useOperarSheet } from '@/lib/operarSheet';
import { Text } from './Text';

type Option = { label: string; body: string; icon: ComponentType<{ size?: number; color?: string }>; to: string };

const OPTIONS: Option[] = [
  { label: 'Comprar', body: 'Elegí un activo del mercado.', icon: ArrowDownLeft, to: '/mercado' },
  { label: 'Vender', body: 'Elegí entre los activos que tenés.', icon: ArrowUpRight, to: '/cartera' },
  { label: 'Dólar MEP', body: 'Comprá o vendé dólares con bonos.', icon: DollarSign, to: '/dolar-mep' },
  { label: 'Caución', body: 'Prestá tu plata a plazo y cobrá una tasa.', icon: Banknote, to: '/caucion' },
  { label: 'Fondos comunes', body: 'Suscribí o rescatá cuotapartes.', icon: PiggyBank, to: '/fondos' },
];

/** Hoja de acciones sobre la barra de pestañas: el contenido se oscurece, la barra sigue visible. */
export function OperarSheet({ bottomOffset }: { bottomOffset: number }) {
  const { colors } = useTheme();
  const router = useRouter();
  const setOpen = useOperarSheet((s) => s.setOpen);

  const go = (to: string) => {
    setOpen(false);
    router.push(to as never);
  };

  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: bottomOffset, justifyContent: 'flex-end' }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={() => setOpen(false)} style={{ ...StyleSheetAbsolute, backgroundColor: 'rgba(0,0,0,0.4)' }} />
      <View accessibilityRole="menu" style={{ backgroundColor: colors.surface, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, padding: 16, paddingBottom: 20, gap: 8 }}>
        <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: 4 }} />
        <Text variant="title">¿Qué querés hacer?</Text>
        {OPTIONS.map(({ label, body, icon: Icon, to }) => (
          <Pressable
            key={label}
            accessibilityRole="menuitem"
            accessibilityLabel={`${label}. ${body}`}
            onPress={() => go(to)}
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, opacity: pressed ? 0.7 : 1 })}
          >
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={20} color={colors.accentInk} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '600' }}>
                {label}
              </Text>
              <Text variant="caption" color="textMuted">
                {body}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const StyleSheetAbsolute = { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0 };
