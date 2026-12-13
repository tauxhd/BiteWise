export const Colors = {
  primary: {
    dark: '#1a3a1a',
    mid: '#2d5c2d',
    green: '#5cb85c',
    accent: '#3b6d11',
    light: '#eaf3de',
  },
  text: {
    onDark: '#ffffff',
    onLight: '#1a3a1a',
    muted: '#9FE1CB',
    subtle: '#5f8f5f',
  },
  nutrition: {
    protein: '#3b6d11',
    carbs: '#639922',
    fat: '#97c459',
    fibre: '#c0dd97',
  },
  ui: {
    background: '#ffffff',
    surface: '#f8f8f8',
    border: '#e5e5e5',
    danger: '#E24B4A',
    warning: '#EF9F27',
    success: '#5cb85c',
  },
} as const;

export type ColorKeys = typeof Colors;