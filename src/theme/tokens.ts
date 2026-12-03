// GENERADO por scripts/gen-tokens.py desde los tokens de diseño. No editar a mano.

export const lightColors = {
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceSunken: '#F8F6EF',
  border: '#E8E3D4',
  borderInput: '#7A7261',
  text: '#1A1608',
  textMuted: '#5C5542',
  textSubtle: '#6B634F',
  accent: '#B45309',
  onAccent: '#FFFFFF',
  accentSoft: '#FEF3C7',
  accentInk: '#78350F',
  positive: '#15803D',
  positiveSoft: '#DCFCE7',
  negative: '#B42318',
  negativeSoft: '#FDE2E0',
  warning: '#854D0E',
  warningSoft: '#FEF9C3',
  danger: '#B42318',
  onDanger: '#FFFFFF',
  disabledBg: '#E4E0D2',
  disabledText: '#5C5542',
  overlay: '#1A1608',
  brandDeep: '#F5B700',
  onBrandDeep: '#1A1608',
  positiveInk: '#14532D',
  negativeInk: '#7A1A12',
  chart1: '#B45309',
  chart2: '#0F766E',
  chart3: '#BE185D',
  chart4: '#1D4ED8',
  chart5: '#57534E',
} as const;

export type ColorRole = keyof typeof lightColors;
export type Colors = { [K in ColorRole]: string };

export const darkColors: Colors = {
  bg: '#12100A',
  surface: '#1C1911',
  surfaceSunken: '#171409',
  border: '#3A3420',
  borderInput: '#948B70',
  text: '#FFF8E1',
  textMuted: '#CFC6A8',
  textSubtle: '#B3AA8C',
  accent: '#FBBF24',
  onAccent: '#1A1608',
  accentSoft: '#3D2E05',
  accentInk: '#FDE68A',
  positive: '#4ADE80',
  positiveSoft: '#14532D',
  negative: '#F87171',
  negativeSoft: '#4A1B1B',
  warning: '#FCD34D',
  warningSoft: '#3A3008',
  danger: '#F87171',
  onDanger: '#1A1608',
  disabledBg: '#2A2618',
  disabledText: '#B3AA8C',
  overlay: '#000000',
  brandDeep: '#F5B700',
  onBrandDeep: '#1A1608',
  positiveInk: '#BBF7D0',
  negativeInk: '#FECACA',
  chart1: '#FBBF24',
  chart2: '#5EEAD4',
  chart3: '#F9A8D4',
  chart4: '#93C5FD',
  chart5: '#D6D3D1',
};

export const typography = {
  caption: { fontSize: 12, lineHeight: 16, weight: '500' as const },
  label: { fontSize: 13, lineHeight: 18, weight: '600' as const },
  bodySm: { fontSize: 14, lineHeight: 20, weight: '400' as const },
  body: { fontSize: 16, lineHeight: 24, weight: '400' as const },
  title: { fontSize: 18, lineHeight: 24, weight: '700' as const },
  heading: { fontSize: 22, lineHeight: 28, weight: '700' as const },
  amount: { fontSize: 32, lineHeight: 38, weight: '700' as const },
  amountHero: { fontSize: 40, lineHeight: 46, weight: '800' as const },
} as const;
export type TypeVariant = keyof typeof typography;

export const space = [0, 4, 8, 12, 16, 20, 24, 32, 48] as const;
export const radius = { sm: 6, md: 10, lg: 16, pill: 999 } as const;
export const size = { controlSm: 36, controlMd: 44, controlLg: 52, touchMin: 44, tabbar: 64, header: 56, screenPad: 16 } as const;
export const motion = { fast: 120, base: 220, slow: 360 } as const;

export const elevation = {
  card: { shadowColor: '#0F1424', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  sheet: { shadowColor: '#0F1424', shadowOpacity: 0.14, shadowRadius: 24, shadowOffset: { width: 0, height: -6 }, elevation: 8 },
} as const;
