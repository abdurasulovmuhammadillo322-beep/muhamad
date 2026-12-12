import { Languages } from 'lucide-react';
import type { Language } from './types';

interface LanguageSwitcherProps {
  language: Language;
  onChange: (language: Language) => void;
}

const languages: { code: Language; label: string }[] = [
  { code: 'uz', label: 'UZ' },
  { code: 'ru', label: 'RU' },
  { code: 'en', label: 'EN' },
];

export default function LanguageSwitcher({ language, onChange }: LanguageSwitcherProps) {
  return (
    <div className="language-control" aria-label="Select language">
      <Languages size={15} aria-hidden="true" />
      <select value={language} onChange={(event) => onChange(event.target.value as Language)}>
        {languages.map((item) => (
          <option value={item.code} key={item.code}>{item.label}</option>
        ))}
      </select>
    </div>
  );
}
