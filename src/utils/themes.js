// Desk themes, color palettes, daily mood options, and aesthetic journal stickers

export const DESK_THEMES = {
  light: {
    id: 'light',
    label: 'Studio Paper',
    emoji: '☀️',
    paperBg: '#ffffff',
    inkDefault: '#242424',
    gridStroke: '#222222',
    weeklyHeaderBg: '#ffffff',
    paperStatusDone: '#054a29',
    paperStatusMissed: '#b91c1c',
    medallionBg: '#faf8f2',
    medallionRing: '#e2ddd3',
    mutedText: '#6b7280',
  },
  sepia: {
    id: 'sepia',
    label: 'Vintage Kraft',
    emoji: '📜',
    paperBg: '#fbf5e8',
    inkDefault: '#2c1e16',
    gridStroke: '#4b382a',
    weeklyHeaderBg: '#f4ebd9',
    paperStatusDone: '#14532d',
    paperStatusMissed: '#991b1b',
    medallionBg: '#f4ebd9',
    medallionRing: '#d6c7ae',
    mutedText: '#786250',
  },
  dark: {
    id: 'dark',
    label: 'Night Desk',
    emoji: '🌙',
    paperBg: '#16161b',
    inkDefault: '#f4f4f6',
    gridStroke: '#2e2e38',
    weeklyHeaderBg: '#1d1d24',
    paperStatusDone: '#34d399',
    paperStatusMissed: '#f87171',
    medallionBg: '#1b1b22',
    medallionRing: '#32323d',
    mutedText: '#9a9aa6',
  },
};

export const COLOR_PALETTES = {
  classic: {
    id: 'classic',
    name: 'Atelier Gold',
    emoji: '✨',
    numberBoxColors: [
      '#C97B6B',
      '#D49764',
      '#CBB36A',
      '#8FA876',
      '#6E9B7D',
      '#5C8E89',
      '#6C8EAD',
      '#7C84B5',
      '#9B84AE',
      '#BA7E9A',
    ],
    trackColors: [
      '#F2DFDB',
      '#F4E6D8',
      '#F3ECD6',
      '#E3EBDC',
      '#DCE8DF',
      '#D8E6E4',
      '#DCE4EC',
      '#E1E3EE',
      '#EAE4F0',
      '#EFE1E8',
    ],
    themeColors: {
      goldBanner: '#CBB879',
      tealBanner: '#3D7A74',
      wheelRing: '#C2BA80',
      bannerInk: '#1f1e1b',
    },
  },
  matcha: {
    id: 'matcha',
    name: 'Botanical Sage',
    emoji: '🌿',
    numberBoxColors: [
      '#687E61',
      '#7A906E',
      '#8FA27E',
      '#9EAE8B',
      '#6E927E',
      '#5A8275',
      '#7E9987',
      '#A69878',
      '#AD866E',
      '#947162',
    ],
    trackColors: [
      '#DCE5D8',
      '#E1E9DC',
      '#E6EDE1',
      '#ECF1E6',
      '#DBE7E0',
      '#D4E2DC',
      '#DFE8E1',
      '#EDE7DA',
      '#EFE2DA',
      '#E7DBD5',
    ],
    themeColors: {
      goldBanner: '#C5CFAF',
      tealBanner: '#567B67',
      wheelRing: '#B7C4A1',
      bannerInk: '#1e2620',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Dusty Rose',
    emoji: '🌸',
    numberBoxColors: [
      '#C47D8B',
      '#CC8D96',
      '#D49EA2',
      '#CE9182',
      '#BA8196',
      '#A87B9B',
      '#9A81AC',
      '#8D84B4',
      '#B985A2',
      '#AE7088',
    ],
    trackColors: [
      '#F1DFE3',
      '#F3E4E6',
      '#F5E9EA',
      '#F3E5E0',
      '#EDE0E7',
      '#E7DDE8',
      '#E3DFEE',
      '#E0DFF0',
      '#EDE0EA',
      '#EADAE0',
    ],
    themeColors: {
      goldBanner: '#E2C5CB',
      tealBanner: '#9E6B7E',
      wheelRing: '#D7B7C0',
      bannerInk: '#281d22',
    },
  },
  mocha: {
    id: 'mocha',
    name: 'Warm Terracotta',
    emoji: '🏺',
    numberBoxColors: [
      '#9A6454',
      '#AD745B',
      '#BC8765',
      '#C49E72',
      '#A68D64',
      '#8A7B64',
      '#7B7268',
      '#966E70',
      '#A88189',
      '#736078',
    ],
    trackColors: [
      '#EADAD5',
      '#EFE0D8',
      '#F2E6DC',
      '#F2E9DB',
      '#EBE3D4',
      '#E3DFD6',
      '#DFDCD8',
      '#EADCDD',
      '#EEE2E5',
      '#DFDBE4',
    ],
    themeColors: {
      goldBanner: '#D5C09D',
      tealBanner: '#8A634D',
      wheelRing: '#C8B28F',
      bannerInk: '#241b16',
    },
  },
  cyber: {
    id: 'cyber',
    name: 'Slate Blue',
    emoji: '🫐',
    numberBoxColors: [
      '#64789C',
      '#7085AA',
      '#7D91B5',
      '#65929C',
      '#5C8A99',
      '#547C99',
      '#6374A6',
      '#777BA8',
      '#8B7EA6',
      '#6C8894',
    ],
    trackColors: [
      '#DEE4EE',
      '#E1E7F0',
      '#E4EAF2',
      '#DCE8EB',
      '#DAE6EA',
      '#D8E3EB',
      '#DEE2EE',
      '#E3E4EE',
      '#E8E5EE',
      '#DFE6E9',
    ],
    themeColors: {
      goldBanner: '#C4CFDF',
      tealBanner: '#4A6785',
      wheelRing: '#B2C0D4',
      bannerInk: '#18202c',
    },
  },
};

export const MOOD_OPTIONS = [
  { id: 'radiant', emoji: '✨', label: 'Radiant', color: '#f59e0b' },
  { id: 'happy', emoji: '😊', label: 'Happy', color: '#10b981' },
  { id: 'focused', emoji: '🎯', label: 'Focused', color: '#3b82f6' },
  { id: 'calm', emoji: '😌', label: 'Calm', color: '#14b8a6' },
  { id: 'tired', emoji: '😴', label: 'Tired', color: '#8b5cf6' },
  { id: 'rough', emoji: '🌧️', label: 'Rough', color: '#ef4444' },
];

export const STICKER_PACK = [
  '🌸', '☕', '📚', '🔥',
  '⭐', '🌿', '🦋', '🎧',
  '🕯️', '💪', '🌙', '🏆',
  '✨', '🎨', '🍓', '💫',
];

export const INK_PALETTES = [
  { name: 'Ballpoint Black', color: '#1c1917' },
  { name: 'Navy Ink', color: '#1d3557' },
  { name: 'Teal Gel', color: '#0f766e' },
  { name: 'Forest Green', color: '#065f46' },
  { name: 'Espresso Brown', color: '#5c3a21' },
  { name: 'Amber Gold', color: '#b45309' },
  { name: 'Crimson', color: '#9f1239' },
  { name: 'Plum Berry', color: '#86198f' },
  { name: 'Royal Violet', color: '#4338ca' },
  { name: 'Slate Blue', color: '#334155' },
];

export const FONT_STYLES = {
  handwriting: {
    id: 'handwriting',
    label: 'Caveat Ink',
    emoji: '✍️',
    family: "'Caveat', cursive",
    sheetSize: 20,
    sheetWeight: '600',
    yOffset: 16.5,
    monthSize: 32,
    monthWeight: '700',
    journalSize: '21px',
  },
  kalam: {
    id: 'kalam',
    label: 'Kalam Pen',
    emoji: '🖋️',
    family: "'Kalam', cursive",
    sheetSize: 15,
    sheetWeight: '400',
    yOffset: 15.5,
    monthSize: 25,
    monthWeight: '700',
    journalSize: '16px',
  },
  patrick: {
    id: 'patrick',
    label: 'Neat Print',
    emoji: '📓',
    family: "'Patrick Hand', cursive",
    sheetSize: 16.5,
    sheetWeight: '400',
    yOffset: 15.5,
    monthSize: 28,
    monthWeight: '400',
    journalSize: '18px',
  },
  dancing: {
    id: 'dancing',
    label: 'Calligraphy',
    emoji: '✒️',
    family: "'Dancing Script', cursive",
    sheetSize: 18,
    sheetWeight: '700',
    yOffset: 16,
    monthSize: 30,
    monthWeight: '700',
    journalSize: '20px',
  },
  serif: {
    id: 'serif',
    label: 'Classic Serif',
    emoji: '📜',
    family: "'Cormorant Garamond', Georgia, serif",
    sheetSize: 16.5,
    sheetWeight: '700',
    yOffset: 15.5,
    monthSize: 26,
    monthWeight: '700',
    journalSize: '18px',
  },
  clean: {
    id: 'clean',
    label: 'Clean Sans',
    emoji: '🔤',
    family: "'Inter', sans-serif",
    sheetSize: 13,
    sheetWeight: '500',
    yOffset: 15,
    monthSize: 22,
    monthWeight: '600',
    journalSize: '14px',
  },
  mono: {
    id: 'mono',
    label: 'Typewriter',
    emoji: '⌨️',
    family: "'Courier Prime', ui-monospace, monospace",
    sheetSize: 12.5,
    sheetWeight: '400',
    yOffset: 15,
    monthSize: 21,
    monthWeight: '700',
    journalSize: '14px',
  },
};

export function getFontSpec(fontStyle) {
  return FONT_STYLES[fontStyle] || FONT_STYLES.handwriting;
}

const DARK_PAPER_GEL_INK_MAP = {
  '#1c1917': '#e2e8f0', // Ballpoint Black -> Silver Gel
  '#1d3557': '#93c5fd', // Navy Ink -> Sky Gel
  '#0f766e': '#5eead4', // Teal Gel -> Aqua Gel
  '#065f46': '#6ee7b7', // Forest Green -> Mint Gel
  '#5c3a21': '#fdba74', // Espresso -> Caramel Gel
  '#b45309': '#fcd34d', // Amber -> Gold Gel
  '#9f1239': '#fda4af', // Crimson -> Rose Gel
  '#86198f': '#f0abfc', // Plum -> Orchid Gel
  '#4338ca': '#a5b4fc', // Royal Violet -> Periwinkle Gel
  '#334155': '#cbd5e1', // Slate -> Frost Gel
};

function lightenHexForDarkPaper(hex) {
  const clean = (hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return '#e2e8f0';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  // Relative luminance check
  const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
  if (lum >= 0.45) return hex;
  // Blend 65% toward crisp soft white for custom dark inks on Night Desk paper
  const mix = (c) => Math.round(c + (242 - c) * 0.65);
  return `#${[mix(r), mix(g), mix(b)]
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('')}`;
}

export function getDisplayInkColor(inkColor, deskTheme, surface = 'paper') {
  if (surface === 'paper' && deskTheme === 'dark') {
    const mapped = DARK_PAPER_GEL_INK_MAP[inkColor?.toLowerCase()];
    if (mapped) return mapped;
    return lightenHexForDarkPaper(inkColor);
  }
  return inkColor || '#1d3557';
}

export function getPalette(paletteId) {
  return COLOR_PALETTES[paletteId] || COLOR_PALETTES.classic;
}

export function getDeskTheme(themeId) {
  return DESK_THEMES[themeId] || DESK_THEMES.light;
}
