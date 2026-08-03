export const colors = {
  primary: '#0F5132',
  primaryDark: '#0A3A24',
  accent: '#2E9E63',
  accentSoft: '#DCEFE3',
  background: '#FBF9F4',
  surface: '#FFFFFF',
  surfaceAlt: '#F3F0E8',
  text: '#14261C',
  textMuted: '#6B7A70',
  border: '#E5E0D6',
  danger: '#C1442E',
  dangerSoft: '#FBE7E3',
  warning: '#D98324',
  warningSoft: '#FBEEDC',
  success: '#2E9E63',
  successSoft: '#DCEFE3',
  overlay: 'rgba(20, 38, 28, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 26,
  pill: 999,
} as const;

export const typography = {
  display: { fontSize: 30, fontWeight: '700' as const, letterSpacing: -0.6 },
  title: { fontSize: 23, fontWeight: '700' as const, letterSpacing: -0.4 },
  heading: { fontSize: 18, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const },
  caption: { fontSize: 13, fontWeight: '400' as const },
  captionStrong: { fontSize: 13, fontWeight: '600' as const },
  micro: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.4 },
} as const;

export const shadow = {
  card: {
    shadowColor: '#14261C',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;
