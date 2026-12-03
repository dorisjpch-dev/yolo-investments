import { View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { directionOf } from '@/domain/money';

interface Props {
  data: number[];
  changePct: string;
  width?: number;
  height?: number;
  label?: string;
}

/** Mini gráfico de línea; el color sigue el signo del período. */
export function Sparkline({ data, changePct, width = 96, height = 32, label }: Props) {
  const { colors } = useTheme();
  if (data.length < 2) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pad = 2;
  const pts = data
    .map((v, i) => `${(i / (data.length - 1)) * (width - pad * 2) + pad},${height - pad - ((v - min) / span) * (height - pad * 2)}`)
    .join(' ');
  const dir = directionOf(changePct);
  const stroke = dir === 'up' ? colors.positive : dir === 'down' ? colors.negative : colors.textMuted;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label ?? 'Variación del día'}>
      <Svg width={width} height={height}>
        <Polyline points={pts} fill="none" stroke={stroke} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      </Svg>
    </View>
  );
}
