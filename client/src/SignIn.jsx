import { useState } from 'react';
import { api } from './api.js';
import { saveSession } from './session.js';
import { useLang } from './i18n.jsx';
import { Mark } from './Icons.jsx';
import LangToggle from './LangToggle.jsx';

export default function SignIn({ onSignedIn }) {
  const { t } = useLang();
  const [reviewer, setReviewer] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  async function go(role) {
    setBusy(true);
    setError(null);
    try {
      const s = await api.signIn(role, role === 'reviewer' ? pin : undefined);
      saveSession(s);
      onSignedIn(s);
    } catch (e) {
      setError(e.status === 403 ? t('signin.bad') : t('err.network'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="signin" id="main">
      <div className="signin-card">
        <div className="signin-brand"><Mark /><span>SchemeCheck</span></div>
        <h1>{t('signin.title')}</h1>
        <p className="lede">{t('signin.lede')}</p>

        {!reviewer ? (
          <div className="signin-options">
            <button type="button" className="btn btn-primary" disabled={busy} onClick={() => go('applicant')}>{t('signin.applicant')}</button>
            <p className="hint">{t('signin.applicantHint')}</p>
            <button type="button" className="btn btn-ghost" onClick={() => setReviewer(true)}>{t('signin.reviewer')}</button>
            <p className="hint">{t('signin.reviewerHint')}</p>
          </div>
        ) : (
          <form className="signin-options" onSubmit={(e) => { e.preventDefault(); go('reviewer'); }}>
            <div className="field">
              <label htmlFor="pin">{t('signin.pin')}</label>
              <input id="pin" type="password" autoComplete="off" value={pin} onChange={(e) => setPin(e.target.value)} aria-invalid={error ? true : undefined} aria-describedby={error ? 'pin-error' : undefined} autoFocus />
              {error && <p className="error" id="pin-error">{error}</p>}
            </div>
            <button type="submit" className="btn btn-primary" disabled={busy || !pin}>{t('signin.go')}</button>
            <button type="button" className="btn btn-quiet" onClick={() => { setReviewer(false); setError(null); }}>{t('signin.back')}</button>
          </form>
        )}
        {!reviewer && error && <p className="banner banner-bad" role="alert">{error}</p>}
        <p className="signin-demo">{t('signin.demo')}</p>
        <LangToggle />
      </div>
    </main>
  );
}
