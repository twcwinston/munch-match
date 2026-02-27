// Munch Match Design System
// Claymorphism Pro Max — Soft 3D, chunky, playful, toy-like, bubbly

export const COLORS = {
  // Primary — Appetizing coral-red (food energy + romantic warmth)
  primary: '#E11D48',        // Rose-600 — bold, appetizing, romantic
  primaryLight: '#FB7185',   // Rose-400 — lighter states
  primaryDark: '#9F1239',    // Rose-800 — pressed states
  primarySoft: '#FEE2E2',    // Rose-100 — backgrounds

  // Secondary — Fresh teal (trust + freshness)
  secondary: '#0D9488',      // Teal-600
  secondaryLight: '#14B8A6', // Teal-500
  secondarySoft: '#CCFBF1',  // Teal-100

  // Accent — Warm gold (appetite stimulant, premium feel)
  accent: '#F59E0B',         // Amber-500
  accentLight: '#FDE68A',    // Amber-200
  accentSoft: '#FEF3C7',     // Amber-100

  // Semantic
  success: '#22C55E',        // Match found!
  successSoft: '#DCFCE7',    // Green-100
  danger: '#EF4444',         // Swipe left / reject
  dangerSoft: '#FEE2E2',     // Red-100
  skip: '#94A3B8',           // Slate-400

  // Backgrounds
  background: '#FFF7ED',     // Orange-50 — warm cream (not cold white)
  surface: '#FFFFFF',
  surfaceElevated: '#FFFBEB', // Amber-50

  // Text
  text: '#1C1917',           // Stone-900
  textSecondary: '#57534E',  // Stone-600
  textMuted: '#A8A29E',      // Stone-400

  // Borders — thicker for claymorphism
  border: '#E7E5E4',         // Stone-200
  borderMedium: '#D6D3D1',   // Stone-300
  borderFocus: '#E11D48',    // Primary for focus rings

  // Overlays
  overlay: 'rgba(28, 25, 23, 0.5)',
  shimmer: 'rgba(245, 158, 11, 0.1)', // Gold shimmer for match

  // Claymorphism shadows
  shadowLight: '#FFFFFF',
  shadowDark: 'rgba(0, 0, 0, 0.1)',
} as const;

export const TYPOGRAPHY = {
  h1: {
    fontFamily: 'Fredoka_700Bold',
    fontSize: 32,
    lineHeight: 40,
  },
  h2: {
    fontFamily: 'Fredoka_600SemiBold',
    fontSize: 24,
    lineHeight: 32,
  },
  h3: {
    fontFamily: 'Fredoka_500Medium',
    fontSize: 20,
    lineHeight: 28,
  },
  body: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 16,
    lineHeight: 24,
  },
  bodyBold: {
    fontFamily: 'Nunito_700Bold',
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: 'Nunito_400Regular',
    fontSize: 13,
    lineHeight: 18,
  },
  button: {
    fontFamily: 'Fredoka_600SemiBold',
    fontSize: 16,
    lineHeight: 24,
  },
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

// Claymorphism shadows — soft, layered, 3D effect
export const SHADOWS = {
  // Standard card shadow
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  // Pressed/active state
  cardPressed: {
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  // Elevated elements (modals, popovers)
  elevated: {
    shadowColor: '#000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  // Button shadow — chunky 3D effect
  button: {
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 0,
    elevation: 4,
  },
  // Button pressed — moves "into" surface
  buttonPressed: {
    shadowColor: '#000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 0,
    elevation: 2,
  },
  // Soft glow for focus states
  focusGlow: {
    shadowColor: '#E11D48',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 0,
  },
  // Inner shadow simulation (use as background layer)
  inner: {
    shadowColor: '#000',
    shadowOffset: { width: -2, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 0,
  },
} as const;

// Claymorphism radii — chunky, rounded
export const RADIUS = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

// Border widths for claymorphism
export const BORDERS = {
  thin: 2,
  medium: 3,
  thick: 4,
} as const;

// Animation timing — soft bounce
export const ANIMATION = {
  fast: 150,
  normal: 200,
  slow: 300,
  // Soft bounce cubic bezier values for spring animations
  bounce: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
  // For useNativeDriver spring configs
  spring: {
    speed: 12,
    bounciness: 8,
  },
} as const;

// Button sizes — minimum 44px for touch targets
export const BUTTON_HEIGHTS = {
  small: 44,   // Minimum touch target
  medium: 52,
  large: 56,
} as const;

// Input sizes
export const INPUT_HEIGHT = 52;

// Minimum touch target (accessibility) — MUST be 44px minimum
export const MIN_TOUCH_TARGET = 44;

// Gap between touch targets
export const TOUCH_GAP = 8;
