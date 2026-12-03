import { View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { ReactNode } from 'react';
import { useTheme } from '@/theme/ThemeProvider';

export interface Slice {
  key: string;
  value: number;
  color: string;
}

interface Props {
  slices: Slice[];
  size?: number;
  stroke?: number;
  center?: ReactNode;
  label: string; // resumen para lectores de pantalla
}

export function DonutChart({ slices, size = 168, stroke = 22, center, label }: Props) {
  const { colors } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  const starts = slices.reduce<number[]>((acc, sl, i) => [...acc, i === 0 ? 0 : acc[i - 1] + (slices[i - 1].value / total) * c], []);
  return (
    <View accessible accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {/* Se rota el contenedor (no el trazo) para arrancar a las 12 en punto en nativo y en web. */}
      <View style={{ transform: [{ rotate: '-90deg' }] }}>
      <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceSunken} strokeWidth={stroke} fill="none" />
          {slices.map((s, i) => {
            const len = (s.value / total) * c;
            return (
              <Circle
                key={s.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={s.color}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${Math.max(len - 2, 0)} ${c}`}
                strokeDashoffset={-starts[i]}
              />
            );
          })}
      </Svg>
      </View>
      <View style={{ position: 'absolute', alignItems: 'center' }}>{center}</View>
    </View>
  );
}
