import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#151515',
    background: '#e1f1e4ff',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#E8F2EC',
    textSecondary: '#52525B',

    primary: '#063C28',
    primaryLight: '#93D991',
    green: '#3B9C3C',
    darkGreen: '#063c28',
    secondary: '#F4C430',
    orange: '#FB6C08',
    red: '#FCA99B',
    darkOrange: '#FB923C',

    // Super-app design
    darkBackground: '#122C34',
    darkSurface: '#292E1E',
    darkSurfaceAlt: '#FFF1E6',
    darkTextPrimary: '#FFFFFF',
    darkTextSecondary: '#7A8D93',
    darkTextMuted: '#7A8D93',

    // Service cards
    cardGroceries: '#436E53',
    cardBills: '#2B5383',
    cardGadgets: '#BD7E3B',
    cardTravel: '#544E6A',

    // Quick actions
    quickActionBackground: '#FFF1E6',

    // Marketplace spotlight
    spotlightBackground: '#292E1E',

    // Accents
    accentGreen: '#10B981',
    accentOrange: '#F97316',

    // Discount badge
    discountBadge: '#E26D5C',

    // Borders
    borderSubtle: '#263238',

    // Bottom navigation
    bottomNavBackground: '#FFFFFF',
    bottomNavActive: '#122C34',
    bottomNavInactive: '#7A8D93',
  },

  dark: {
    // Main dark theme
    text: '#FFFFFF',
    background: '#122C34',
    backgroundElement: '#292E1E',
    backgroundSelected: '#436E53',
    textSecondary: '#7A8D93',

    primary: '#122C34',
    primaryLight: '#93D991',
    green: '#3B9C3C',
    darkGreen: '#063c28',

    secondary: '#F4C430',
    orange: '#FB6C08',
    red: '#FCA99B',
    darkOrange: '#FB923C',

    // Super-app design
    darkBackground: '#122C34',
    darkSurface: '#292E1E',
    darkSurfaceAlt: '#FFF1E6',

    darkTextPrimary: '#FFFFFF',
    darkTextSecondary: '#7A8D93',
    darkTextMuted: '#7A8D93',

    // Service cards
    cardGroceries: '#436E53',
    cardBills: '#2B5383',
    cardGadgets: '#BD7E3B',
    cardTravel: '#544E6A',

    // Quick actions
    quickActionBackground: '#FFF1E6',

    // Marketplace spotlight
    spotlightBackground: '#292E1E',

    // Accents
    accentGreen: '#10B981',
    accentOrange: '#F97316',

    // Discount badge
    discountBadge: '#E26D5C',

    // Borders
    borderSubtle: '#263238',

    // Bottom navigation
    bottomNavBackground: '#FFFFFF',
    bottomNavActive: '#122C34',
    bottomNavInactive: '#7A8D93',
  },
} as const;

export type ThemeColor =
  | keyof typeof Colors.light
  | keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },

  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },

  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({
  ios: 50,
  android: 80,
}) ?? 0;

export const MaxContentWidth = 800;