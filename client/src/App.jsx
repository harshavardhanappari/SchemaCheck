import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { clearSession, loadSession } from './session.js';
import { LangProvider, useLang } from './i18n.jsx';
import { CheckIcon, ListIcon, Mark } from './Icons.jsx';
import { ToastProvider } from './Toast.jsx';
import CheckScreen from './CheckScreen.jsx';
import SavedScreen from './SavedScreen.jsx';
import SignIn from './SignIn.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import LangToggle from './LangToggle.jsx';
import Shortcuts from './Shortcuts.jsx';

const SCREENS = {
  applicant: [
    { id: 'check', labelKey: 'nav.check', Icon: CheckIcon },
    { id: 'saved', labelKey: 'nav.saved', Icon: ListIcon }
  ],
  reviewer: [{ id: 'review', labelKey: 'nav.review', Icon: ListIcon }]
};

const typing = (el) => el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable);

function Shell() {
  const { t } = useLang();
  const [session, setSession] = useState(loadSession);
  const [screen, setScreen] = useState(() => (loadSession()?.role === 'reviewer' ? 'review' : 'check'));
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(null);
  const [help, setHelp] = useState(false);

  const role = session?.role;
  const screens = SCREENS[role] ?? [];
  const current = screens.find((x) => x.id === screen) ?? screens[0];

  useEffect(() => {
    if (!session) return;
    api.schemes().then(setCatalog).catch((e) => setCatalogError(e.message === 'network' ? t('err.network') : e.message));
  }, [session]); // eslint-disable-line react-hooks/exhaustive-deps

  // A 401 from any call (expired token, server restart) sends the person back to sign in.
  useEffect(() => {
    const out = () => setSession(null);
    window.addEventListener('schemecheck:signed-out', out);
    return () => window.removeEventListener('schemecheck:signed-out', out);
  }, []);

  useEffect(() => {
    document.title = current ? `SchemeCheck: ${t(current.labelKey)}` : 'SchemeCheck';
  }, [current, t]);

  const go = useCallback((id) => setScreen(id), []);
  useEffect(() => {
    if (!session) return undefined;
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); window.dispatchEvent(new Event('schemecheck:check')); return; }
      if (e.altKey && (e.code === 'Digit1' || e.code === 'Digit2')) {
        const target = screens[e.code === 'Digit1' ? 0 : 1];
        if (target) { e.preventDefault(); go(target.id); }
        return;
      }
      if (e.key === '?' && !typing(document.activeElement)) { e.preventDefault(); setHelp(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [session, screens, go]);

  if (!session) return <SignIn onSignedIn={(s) => { setSession(s); setScreen(s.role === 'reviewer' ? 'review' : 'check'); }} />;

  const signOut = () => { clearSession(); setSession(null); setCatalog(null); };

  return (
    <div className="shell">
      <a className="skip-link" href="#main">{t('skip')}</a>
      <aside className="sidebar" aria-label={t('side.label')}>
        <div className="brand">
          <Mark />
          <div>
            <div className="brand-name">SchemeCheck</div>
            <div className="brand-scope">{t('brand.scope')}</div>
          </div>
        </div>
        <nav aria-label={t('nav.main')} style={{ '--i': Math.max(0, screens.findIndex((x) => x.id === current?.id)) }}>
          <span className="nav-pill" aria-hidden="true" />
          {screens.map(({ id, labelKey, Icon }) => (
            <button key={id} type="button" className="nav-item" aria-current={current?.id === id ? 'page' : undefined} onClick={() => go(id)}>
              <Icon />
              {t(labelKey)}
            </button>
          ))}
        </nav>
        <div className="role-chip">
          <span className="role-name">{t(`role.${role}`)}</span>
          <button type="button" className="link-btn" onClick={signOut}>{t('role.switch')}</button>
        </div>
        <LangToggle />
        <ThemeToggle />
        <button type="button" className="link-btn keys-btn" onClick={() => setHelp(true)}>{t('keys.open')} <kbd>?</kbd></button>
        <p className="sidebar-note">{t('side.note')}</p>
      </aside>

      <main className="canvas" id="main" tabIndex={-1}>
        {catalogError && <p className="banner banner-bad" role="alert">{catalogError}</p>}
        <div className="screen" key={current?.id}>
          {current?.id === 'check' && <CheckScreen catalog={catalog} onOpenSaved={() => go('saved')} />}
          {current?.id === 'saved' && <SavedScreen catalog={catalog} />}
          {current?.id === 'review' && <SavedScreen catalog={catalog} reviewer />}
        </div>
      </main>
      <Shortcuts open={help} onClose={() => setHelp(false)} />
    </div>
  );
}

export default function App() {
  return (
    <LangProvider>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </LangProvider>
  );
}
