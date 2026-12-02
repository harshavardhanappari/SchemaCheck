import { useEffect, useState } from 'react';
import { AutoIcon, MoonIcon, SunIcon } from './Icons.jsx';
import { useLang } from './i18n.jsx';

const KEY = 'schemecheck-theme';
const OPTIONS = [
  { id: 'light', labelKey: 'theme.light', Icon: SunIcon },
  { id: 'dark', labelKey: 'theme.dark', Icon: MoonIcon },
  { id: 'auto', labelKey: 'theme.auto', Icon: AutoIcon }
];

function readSaved() {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto'; // storage can be blocked (private windows); the app still works
  }
}

/** Light, dark, or follow the device. Auto removes the override so the stylesheet follows prefers-color-scheme. */
export default function ThemeToggle() {
  const { t } = useLang();
  const [theme, setTheme] = useState(readSaved);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'auto') root.removeAttribute('data-theme');
    else root.dataset.theme = theme;
    try {
      if (theme === 'auto') localStorage.removeItem(KEY);
      else localStorage.setItem(KEY, theme);
    } catch { /* ignore */ }
  }, [theme]);

  return (
    <div className="theme" role="group" aria-label={t('theme.label')}>
      {OPTIONS.map(({ id, labelKey, Icon }) => (
        <button key={id} type="button" className="theme-btn" aria-pressed={theme === id} onClick={() => setTheme(id)} title={id === 'auto' ? t('theme.autoTitle') : t('theme.title', { name: t(labelKey) })}>
          <Icon />
          <span>{t(labelKey)}</span>
        </button>
      ))}
    </div>
  );
}
