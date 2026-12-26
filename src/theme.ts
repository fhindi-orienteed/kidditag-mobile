// Exact KiddiTag logo & brand palette (synced with kidditag-web _variables.scss)
export const LightColors = {
  primary: '#582be8',       // Logo Purple ("Kiddi" & shield)
  primaryDark: '#4b22ce',
  primaryDeep: '#1b104a',
  primarySoft: '#f4f0ff',
  primaryBorder: '#e4d8ff',

  green: '#0ea76b',         // Logo Green ("Tag" & shield accent)
  greenDark: '#0a8453',
  greenSoft: '#eaf8f1',
  greenBorder: '#b9eed5',

  danger: '#e53e3e',
  dangerSoft: '#fff1f1',
  dangerBorder: '#fed7d7',

  amber: '#d97706',
  amberSoft: '#fffbeb',
  blue: '#2563eb',
  blueSoft: '#eff6ff',
  pink: '#db2777',
  pinkSoft: '#fdf2f8',

  bg: '#faf9fe',
  surface: '#ffffff',
  surfaceSubtle: '#f5f3fc',
  border: '#e7e2f5',
  borderSubtle: '#eeeaf8',

  text: '#140d3a',
  textBody: '#595573',
  textMuted: '#8d89a5',
  textLight: '#a6a2bc',
};

export const DarkColors: typeof LightColors = {
  primary: '#7c56ff',
  primaryDark: '#633ef0',
  primaryDeep: '#120d26',
  primarySoft: 'rgba(124, 86, 255, 0.18)',
  primaryBorder: 'rgba(124, 86, 255, 0.36)',

  green: '#22c58b',
  greenDark: '#16a36e',
  greenSoft: 'rgba(34, 197, 139, 0.16)',
  greenBorder: 'rgba(34, 197, 139, 0.34)',

  danger: '#f87171',
  dangerSoft: 'rgba(248, 113, 113, 0.16)',
  dangerBorder: 'rgba(248, 113, 113, 0.34)',

  amber: '#fbbf24',
  amberSoft: 'rgba(251, 191, 36, 0.16)',
  blue: '#60a5fa',
  blueSoft: 'rgba(96, 165, 250, 0.16)',
  pink: '#f472b6',
  pinkSoft: 'rgba(244, 114, 182, 0.16)',

  bg: '#0e0b1a',
  surface: '#171329',
  surfaceSubtle: '#1f1a36',
  border: '#2e274d',
  borderSubtle: '#241e3d',

  text: '#f4f2ff',
  textBody: '#c3bddf',
  textMuted: '#928bb4',
  textLight: '#706894',
};

export type ThemeColors = typeof LightColors;

// Default export kept for backwards compatibility
export const Colors = LightColors;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};
