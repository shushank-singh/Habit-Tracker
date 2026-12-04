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
    paperBg: '#1b2029',
    inkDefault: '#f1f5f9',
    gridStroke: '#475569',
    weeklyHeaderBg: '#242b38',
    paperStatusDone: '#34d399',
    paperStatusMissed: '#fb7185',
    medallionBg: '#232936',
    medallionRing: '#3b4559',
    mutedText: '#94a3b8',
  },
};

export const COLOR_PALETTES = {
  classic: {
    id: 'classic',
    name: 'Classic Rainbow',
    emoji: '🌈',
    numberBoxColors: [
      '#E06B5E', // 1: Coral Red
      '#EA963E', // 2: Orange
      '#F0C944', // 3: Yellow
      '#97C248', // 4: Lime Green
      '#64B76B', // 5: Emerald / Mint Green
      '#44B1A7', // 6: Teal / Cyan
      '#55A2D7', // 7: Sky Blue
      '#6F86D2', // 8: Periwinkle / Blue
      '#9B76C7', // 9: Lavender / Purple
      '#D472A8', // 10: Pink / Magenta
    ],
    trackColors: [
      '#F3B6B0',
      '#F9D1A4',
      '#FCE9A7',
      '#D4E8AC',
      '#BCE3BE',
      '#B0E0DA',
      '#B6DAF1',
      '#C2CDF0',
      '#D8C5ED',
      '#F0C1DC',
    ],
    themeColors: {
      goldBanner: '#D4C467',
      tealBanner: '#1D9589',
      wheelRing: '#C6C461',
      bannerInk: '#242424',
    },
  },
  matcha: {
    id: 'matcha',
    name: 'Matcha & Sage',
    emoji: '🍵',
    numberBoxColors: [
      '#5E7A52',
      '#739362',
      '#8AA874',
      '#A1BC86',
      '#6E9E84',
      '#4D8B78',
      '#84A98C',
      '#B59E6E',
      '#C48B6A',
      '#A47158',
    ],
    trackColors: [
      '#D5E3CE',
      '#DCE8D3',
      '#E3EED8',
      '#EBF3DF',
      '#D3E6DC',
      '#C8DFD7',
      '#DCE7DF',
      '#EFE6D2',
      '#F2DFD3',
      '#E8D5CB',
    ],
    themeColors: {
      goldBanner: '#C9D6A5',
      tealBanner: '#5B8A72',
      wheelRing: '#B7C995',
      bannerInk: '#1f2b22',
    },
  },
  sakura: {
    id: 'sakura',
    name: 'Cherry Blossom',
    emoji: '🌸',
    numberBoxColors: [
      '#E27D93',
      '#EA94A3',
      '#F1AAB2',
      '#E9967A',
      '#D885A3',
      '#C57CAC',
      '#B084CC',
      '#9A8CD6',
      '#D989B5',
      '#C46D8E',
    ],
    trackColors: [
      '#FAD6DE',
      '#FCE0E5',
      '#FDE7EA',
      '#FCE2D8',
      '#F5D6E2',
      '#EDD3E5',
      '#E5D6F1',
      '#DFDAF5',
      '#F4D7E8',
      '#EFCBD9',
    ],
    themeColors: {
      goldBanner: '#F5C6CE',
      tealBanner: '#C57B96',
      wheelRing: '#E9B7C4',
      bannerInk: '#2d1c24',
    },
  },
  mocha: {
    id: 'mocha',
    name: 'Vintage Mocha',
    emoji: '☕',
    numberBoxColors: [
      '#8D5B4C',
      '#A46E54',
      '#BA845C',
      '#C99E67',
      '#B08D57',
      '#8C7A5B',
      '#7A6F64',
      '#9B6A6C',
      '#B5838D',
      '#6D597A',
    ],
    trackColors: [
      '#E8D3CC',
      '#EEDBD1',
      '#F3E4D7',
      '#F4E9D4',
      '#ECE2CE',
      '#E3DDD2',
      '#DDD9D4',
      '#EAD7D8',
      '#F0DFE3',
      '#DCD6E2',
    ],
    themeColors: {
      goldBanner: '#D8BE94',
      tealBanner: '#8A624B',
      wheelRing: '#CBB188',
      bannerInk: '#241a14',
    },
  },
  cyber: {
    id: 'cyber',
    name: 'Cyber Glow',
    emoji: '⚡',
    numberBoxColors: [
      '#FF3E8A',
      '#FF6B4A',
      '#F5B700',
      '#38D399',
      '#06B6D4',
      '#3B82F6',
      '#6366F1',
      '#9333EA',
      '#EC4899',
      '#14B8A6',
    ],
    trackColors: [
      '#FFC2DA',
      '#FFD1C4',
      '#FCE8A6',
      '#BDF3DE',
      '#B5ECF7',
      '#BFD8FC',
      '#CCD0FB',
      '#DFC2FB',
      '#FAC2E2',
      '#B7EFE8',
    ],
    themeColors: {
      goldBanner: '#F5D042',
      tealBanner: '#0EA5E9',
      wheelRing: '#A78BFA',
      bannerInk: '#161426',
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
