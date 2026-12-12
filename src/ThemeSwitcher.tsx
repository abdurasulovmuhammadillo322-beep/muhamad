import { Check, Moon, Palette, Sun, Sunrise } from 'lucide-react';
import { accentColors } from './theme';
import type { Accent, ThemeMode } from './types';
import type { Dictionary } from './translations';

interface ThemeSwitcherProps {
  mode: ThemeMode;
  accent: Accent;
  t: Dictionary;
  onModeChange: (mode: ThemeMode) => void;
  onAccentChange: (accent: Accent) => void;
}

const modes: { key: ThemeMode; icon: typeof Sun; label: keyof Dictionary }[] = [
  { key: 'morning', icon: Sunrise, label: 'modeMorning' },
  { key: 'day', icon: Sun, label: 'modeDay' },
  { key: 'night', icon: Moon, label: 'modeNight' },
];

const accentLabels: Record<Accent, keyof Dictionary> = {
  indigo: 'accentIndigo',
  emerald: 'accentEmerald',
  amber: 'accentAmber',
  rose: 'accentRose',
};

export default function ThemeSwitcher({
  mode, accent, t, onModeChange, onAccentChange,
}: ThemeSwitcherProps) {
  return (
    <div className="theme-controls">
      <div className="mode-switch" aria-label="Choose display mode">
        {modes.map(({ key, icon: Icon, label }) => (
          <button
            type="button"
            className={`mode-option ${mode === key ? 'selected' : ''}`}
            key={key}
            title={t[label]}
            aria-label={t[label]}
            aria-pressed={mode === key}
            onClick={() => onModeChange(key)}
          >
            <Icon size={16} />
          </button>
        ))}
      </div>
      <details className="accent-picker">
        <summary aria-label={t.accent} title={t.accent}><Palette size={15} /></summary>
        <div className="accent-popover">
          <span className="accent-title">{t.accent}</span>
          <div className="accent-options">
            {(Object.keys(accentColors) as Accent[]).map((color) => (
              <button
                type="button"
                key={color}
                aria-label={t[accentLabels[color]]}
                title={t[accentLabels[color]]}
                className={`accent-dot ${accent === color ? 'chosen' : ''}`}
                style={{ '--swatch': accentColors[color].color } as React.CSSProperties}
                onClick={() => onAccentChange(color)}
              >
                {accent === color && <Check size={12} />}
              </button>
            ))}
          </div>
        </div>
      </details>
    </div>
  );
}
