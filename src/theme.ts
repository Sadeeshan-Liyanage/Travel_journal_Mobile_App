export const lightColors = {
  primary: '#0F766E',
  primaryDark: '#115E59',
  primarySoft: '#CCFBF1',
  onPrimary: '#FFFFFF',
  accent: '#F59E0B',
  bg: '#F8F6F1',
  card: '#FFFFFF',
  text: '#1F2937',
  muted: '#6B7280',
  border: '#E5E7EB',
  danger: '#DC2626',
  success: '#16A34A',
};

export type Palette = typeof lightColors;

export const darkColors: Palette = {
  primary: '#2DD4BF',
  primaryDark: '#99F6E4',
  primarySoft: '#123B38',
  onPrimary: '#042F2E',
  accent: '#FBBF24',
  bg: '#0F1417',
  card: '#1A2126',
  text: '#F3F4F6',
  muted: '#9CA3AF',
  border: '#2A343B',
  danger: '#EF4444',
  success: '#4ADE80',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = { sm: 8, md: 14, lg: 20 };

export const shadow = {
  shadowColor: '#000',
  shadowOpacity: 0.08,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 3 },
  elevation: 3,
};
