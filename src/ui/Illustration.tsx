import { View } from 'react-native';
import Svg, { Circle, Rect, Path } from 'react-native-svg';
import { lightColors as c } from '@/theme/tokens';

export type IllustrationKind = 'portfolio' | 'order' | 'privacy';

/** Ilustraciones propias y abstractas (formas geométricas en la paleta de la app). */
export function Illustration({ kind, size = 260 }: { kind: IllustrationKind; size?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width={size} height={size} viewBox="0 0 260 260">
      <Circle cx={130} cy={130} r={118} fill={c.accentSoft} opacity={0.45} />
      {kind === 'portfolio' && (
        <>
          <Circle cx={130} cy={130} r={70} fill="none" stroke={c.accentSoft} strokeWidth={26} />
          <Circle cx={130} cy={130} r={70} fill="none" stroke={c.accent} strokeWidth={26} strokeDasharray="250 440" transform="rotate(-90 130 130)" />
          <Circle cx={130} cy={130} r={70} fill="none" stroke={c.brandDeep} strokeWidth={26} strokeDasharray="70 440" strokeDashoffset={-262} transform="rotate(-90 130 130)" />
          <Rect x={92} y={118} width={76} height={10} rx={5} fill={c.brandDeep} />
          <Rect x={104} y={136} width={52} height={8} rx={4} fill={c.accent} opacity={0.6} />
        </>
      )}
      {kind === 'order' && (
        <>
          <Rect x={58} y={64} width={144} height={132} rx={18} fill="#FFFFFF" stroke={c.border} strokeWidth={2} />
          <Rect x={76} y={84} width={60} height={10} rx={5} fill={c.brandDeep} />
          <Rect x={76} y={108} width={108} height={8} rx={4} fill={c.border} />
          <Rect x={76} y={126} width={90} height={8} rx={4} fill={c.border} />
          <Rect x={76} y={150} width={108} height={30} rx={10} fill={c.accent} />
          <Path d="M156 158 L164 166 L176 152" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </>
      )}
      {kind === 'privacy' && (
        <>
          <Rect x={84} y={118} width={92} height={74} rx={16} fill={c.brandDeep} />
          <Path d="M104 118 V102 a26 26 0 0 1 52 0 V118" stroke={c.accent} strokeWidth={12} fill="none" strokeLinecap="round" />
          <Circle cx={130} cy={152} r={10} fill="#FFFFFF" />
          <Rect x={127} y={156} width={6} height={18} rx={3} fill="#FFFFFF" />
        </>
      )}
    </Svg>
    </View>
  );
}
