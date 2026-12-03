import { Fragment } from 'react';
import { View } from 'react-native';
import Svg, { Line, Path, Polyline, Rect } from 'react-native-svg';
import type { Bar } from '@/api';
import { formatMoney } from '@/domain/money';
import { useTheme } from '@/theme/ThemeProvider';
import { Text } from './Text';

interface Props {
  bars: Bar[];
  mode: 'line' | 'candles';
  width: number;
  height?: number;
  label: string;
  currency?: 'ARS' | 'USD';
}

const PAD = { top: 8, bottom: 8, left: 4, right: 4 };

/** Gráfico de precio en SVG: línea con área o velas. Máximo y mínimo del rango se muestran como texto. */
export function PriceChart({ bars, mode, width, height = 180, label, currency = 'ARS' }: Props) {
  const { colors } = useTheme();
  if (bars.length < 2) return <View style={{ width, height }} />;

  const hi = Math.max(...bars.map((b) => b.h));
  const lo = Math.min(...bars.map((b) => b.l));
  const span = hi - lo || 1;
  const w = width - PAD.left - PAD.right;
  const h = height - PAD.top - PAD.bottom;
  const slot = w / bars.length;
  const x = (i: number) => PAD.left + (i + 0.5) * slot;
  const y = (v: number) => PAD.top + (1 - (v - lo) / span) * h;
  const tone = bars[bars.length - 1].c >= bars[0].o ? colors.positive : colors.negative;
  const bodyW = Math.max(Math.min(slot * 0.6, 10), 2);

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width }}>
      <Svg width={width} height={height}>
        {[0, 0.5, 1].map((t) => (
          <Line key={t} x1={0} x2={width} y1={PAD.top + t * h} y2={PAD.top + t * h} stroke={colors.border} strokeWidth={1} strokeDasharray="3 4" />
        ))}
        {mode === 'line' ? (
          <>
            <Path
              d={`M ${x(0)} ${y(bars[0].c)} ${bars.map((b, i) => `L ${x(i)} ${y(b.c)}`).join(' ')} L ${x(bars.length - 1)} ${PAD.top + h} L ${x(0)} ${PAD.top + h} Z`}
              fill={tone}
              opacity={0.1}
            />
            <Polyline points={bars.map((b, i) => `${x(i)},${y(b.c)}`).join(' ')} fill="none" stroke={tone} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          </>
        ) : (
          bars.map((b, i) => {
            const color = b.c >= b.o ? colors.positive : colors.negative;
            return (
              <Fragment key={b.t}>
                <Line x1={x(i)} x2={x(i)} y1={y(b.h)} y2={y(b.l)} stroke={color} strokeWidth={1.5} />
                <Rect x={x(i) - bodyW / 2} y={y(Math.max(b.o, b.c))} width={bodyW} height={Math.max(Math.abs(y(b.o) - y(b.c)), 1)} fill={color} rx={1} />
              </Fragment>
            );
          })
        )}
      </Svg>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text variant="caption" color="textSubtle">
          Mín. {formatMoney(String(lo), currency)}
        </Text>
        <Text variant="caption" color="textSubtle">
          Máx. {formatMoney(String(hi), currency)}
        </Text>
      </View>
    </View>
  );
}
