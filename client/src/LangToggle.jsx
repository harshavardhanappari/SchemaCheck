import { useLang } from './i18n.jsx';

export default function LangToggle() {
  const { lang, setLang, t } = useLang();
  return (
    <div className="theme lang" role="group" aria-label={t('lang.label')}>
      <button type="button" className="theme-btn" aria-pressed={lang === 'en'} onClick={() => setLang('en')} lang="en">English</button>
      <button type="button" className="theme-btn" aria-pressed={lang === 'hi'} onClick={() => setLang('hi')} lang="hi">हिन्दी</button>
    </div>
  );
}
