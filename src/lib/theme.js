export const defaultPalette = {
  primary: '#0b6b4f',
  primaryDark: '#0b4a37',
  primaryEdge: '#0e8a62',
  accent: '#c9a24a',
  accentHover: '#d8b35f',
  bgFrom: '#fbf7ee',
  bgTo: '#f3ede0',
  card: '#ffffff',
  ink: '#1a2e2a',
  text: '#334840',
  muted: '#6a7570',
  label: '#6a7570',
  line: '#e6dfcd',
  dash: '#ece7d7',
  headerText: '#ffffff',
  headerSub: '#e8f3ee',
  danger: '#a4341d',
  dangerHover: '#c04024',
  chipSelectedBg: '#fff6e0',
  chipDisabledBg: '#ece9df',
  chipDisabledBorder: '#bfbaad',
  chipDisabledText: '#8a8676',
  priceChipText: '#1a2e2a',
  priceChipLabel: '#fbf7ee',
};

const cssVarMap = {
  '--green': 'primary',
  '--green-edge': 'primaryEdge',
  '--cream': 'bgFrom',
  '--ink': 'ink',
  '--muted': 'muted',
  '--gold': 'accent',
  '--gold-hover': 'accentHover',
  '--line': 'line',
  '--dash': 'dash',
  '--danger': 'danger',
  '--danger-hover': 'dangerHover',
};

export function applyTheme(palette = defaultPalette, root = document.documentElement) {
  for (const [cssVar, key] of Object.entries(cssVarMap)) {
    root.style.setProperty(cssVar, palette[key]);
  }
}

if (typeof document !== 'undefined') applyTheme();
