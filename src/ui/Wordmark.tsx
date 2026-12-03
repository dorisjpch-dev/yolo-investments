import { View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';
import { lightColors } from '@/theme/tokens';
import { Text } from './Text';

/** Marca de yolo-investments: disco de tinta con línea de crecimiento amarilla. Funciona sobre cualquier fondo. */
export function Wordmark({ size = 72, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="yolo-investments" style={{ alignItems: 'center', gap: 16 }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Circle cx={50} cy={50} r={46} fill={lightColors.onBrandDeep} />
        <Circle cx={74} cy={26} r={7} fill={lightColors.brandDeep} />
        <Polyline points="27,64 42,49 54,57 70,38" fill="none" stroke={lightColors.brandDeep} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        <Polyline points="60,38 70,38 70,48" fill="none" stroke={lightColors.brandDeep} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
      {withText ? (
        <Text variant="amountHero" style={{ color: lightColors.onBrandDeep, letterSpacing: -1 }}>
          yolo-{'\n'}investments
        </Text>
      ) : null}
    </View>
  );
}
