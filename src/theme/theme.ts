import { createTheme } from '@shopify/restyle';

const palette = {
  primaryBlue: '#1A56DB',
  primaryLightBlue: '#EBF0FF',
  primaryDarkBlue: '#0F3FAA',
  white: '#FFFFFF',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray900: '#111827',
  successGreen: '#10B981',
  successLight: '#D1FAE5',
  warningAmber: '#F59E0B',
  warningLight: '#FEF3C7',
  errorRed: '#EF4444',
  errorLight: '#FEE2E2',
  committeeGold: '#D97706',
  adminDark: '#111827',
  supportTeal: '#0D9488',
  tealLight: '#CCFBF1',
  purpleElection: '#7C3AED',
  purpleLight: '#EDE9FE',
  transparent: 'transparent',
};

const theme = createTheme({
  colors: {
    ...palette,
    mainBackground: palette.gray50,
    cardBackground: palette.white,
    text: palette.gray900,
    textSecondary: palette.gray500,
    textMuted: palette.gray400,
    border: palette.gray200,
    primary: palette.primaryBlue,
    primaryLight: palette.primaryLightBlue,
    danger: palette.errorRed,
    dangerLight: palette.errorLight,
    success: palette.successGreen,
    successLight: palette.successLight,
    warning: palette.warningAmber,
    warningLight: palette.warningLight,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 16,
    lg: 24,
    xl: 32,
    '2xl': 48,
  },
  borderRadii: {
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    full: 9999,
  },
  textVariants: {
    display: {
      fontSize: 28,
      fontWeight: '700',
      color: 'text',
    },
    h1: {
      fontSize: 22,
      fontWeight: '700',
      color: 'text',
    },
    h2: {
      fontSize: 18,
      fontWeight: '600',
      color: 'text',
    },
    h3: {
      fontSize: 16,
      fontWeight: '600',
      color: 'text',
    },
    body: {
      fontSize: 16,
      fontWeight: '400',
      color: 'text',
    },
    bodySm: {
      fontSize: 14,
      fontWeight: '400',
      color: 'text',
    },
    caption: {
      fontSize: 12,
      fontWeight: '400',
      color: 'textSecondary',
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: 'text',
    },
    button: {
      fontSize: 16,
      fontWeight: '600',
      color: 'white',
    },
    defaults: {
      fontSize: 16,
      color: 'text',
    },
  },
});

export type Theme = typeof theme;
export default theme;
