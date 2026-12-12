import type { Accent, ThemeMode } from './types';

export const themeModes: Record<ThemeMode, { labelKey: 'modeMorning' | 'modeDay' | 'modeNight' }> = {
  morning: { labelKey: 'modeMorning' },
  day: { labelKey: 'modeDay' },
  night: { labelKey: 'modeNight' },
};

export const accentColors: Record<Accent, { label: string; color: string }> = {
  indigo: { label: 'Indigo', color: '#6558d3' },
  emerald: { label: 'Emerald', color: '#0f9f78' },
  amber: { label: 'Amber', color: '#dc8c26' },
  rose: { label: 'Rose', color: '#df5c7c' },
};
