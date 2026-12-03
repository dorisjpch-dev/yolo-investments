import { View } from 'react-native';
import type { OperationStatus } from '@/api';
import { radius } from '@/theme/tokens';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

const LABEL: Record<OperationStatus, string> = {
  iniciada: 'Pendiente',
  ejecutada: 'Ejecutada',
  cancelada: 'Cancelada',
  rechazada: 'Rechazada',
  colocada: 'Colocada',
  vencida: 'Finalizada',
};

export function StatusPill({ status }: { status: OperationStatus }) {
  const { colors } = useTheme();
  const tone = {
    iniciada: { bg: colors.warningSoft, fg: colors.warning },
    ejecutada: { bg: colors.positiveSoft, fg: colors.positiveInk },
    colocada: { bg: colors.accentSoft, fg: colors.accentInk },
    vencida: { bg: colors.surfaceSunken, fg: colors.textMuted },
    cancelada: { bg: colors.surfaceSunken, fg: colors.textMuted },
    rechazada: { bg: colors.negativeSoft, fg: colors.negativeInk },
  }[status];
  return (
    <View style={{ backgroundColor: tone.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 3 }}>
      <Text variant="caption" style={{ color: tone.fg, fontWeight: '700' }}>
        {LABEL[status]}
      </Text>
    </View>
  );
}
