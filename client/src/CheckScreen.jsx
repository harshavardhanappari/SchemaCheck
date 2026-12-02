import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api.js';
import { liveChecks } from './format.js';
import { useLang, useNames } from './i18n.jsx';
import { useToast } from './Toast.jsx';
import LiveRules, { useLiveText } from './LiveRules.jsx';
import ResultPanel from './ResultPanel.jsx';

const EMPTY = {
  schemeId: '', name: '', nationalId: '', dateOfBirth: '', annualIncome: '',
  residencyYears: '', documents: [], incomeCertificateIssuedOn: ''
};

// The form holds strings; the API wants numbers. Empty strings become undefined so the server says "Required".
const toPayload = (f) => ({
  schemeId: f.schemeId,
  name: f.name,
  nationalId: f.nationalId,
  dateOfBirth: f.dateOfBirth || undefined,
  annualIncome: f.annualIncome === '' ? undefined : Number(f.annualIncome),
  residencyYears: f.residencyYears === '' ? undefined : Number(f.residencyYears),
  documents: f.documents,
  incomeCertificateIssuedOn: f.documents.includes('income_certificate') && f.incomeCertificateIssuedOn ? f.incomeCertificateIssuedOn : null
});

const fromSample = (a) => ({
  ...a,
  annualIncome: String(a.annualIncome),
  residencyYears: String(a.residencyYears),
  incomeCertificateIssuedOn: a.incomeCertificateIssuedOn ?? ''
});

// Which field each kind of finding points at, for the "go fix it" buttons.
const FIELD_FOR = {
  NAME_MISMATCH: 'name', IDENTITY_NOT_FOUND: 'nationalId', DOB_MISMATCH: 'dateOfBirth', AGE_BELOW_MIN: 'dateOfBirth', AGE_ABOVE_MAX: 'dateOfBirth',
  INCOME_ABOVE_LIMIT: 'annualIncome', RESIDENCY_TOO_SHORT: 'residencyYears',
  INCOME_CERT_EXPIRED: 'incomeCertificateIssuedOn', INCOME_CERT_DATE_MISSING: 'incomeCertificateIssuedOn'
};

function Field({ id, label, hint, error, live, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {live && !error && <p className={`hint hint-live hint-${live.state}`} key={live.text}>{live.text}</p>}
      {hint && !error && !live && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function CheckScreen({ catalog, onOpenSaved }) {
  const { t, lang } = useLang();
  const names = useNames();
  const toast = useToast();
  const formRef = useRef(null);

  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [samples, setSamples] = useState([]);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [checkedForm, setCheckedForm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [flash, setFlash] = useState(0);

  useEffect(() => { api.samples().then(setSamples).catch(() => setSamples([])); }, []);
  useEffect(() => {
    if (catalog && !form.schemeId) setForm((f) => ({ ...f, schemeId: catalog.schemes[0].id }));
  }, [catalog, form.schemeId]);

  const scheme = useMemo(() => catalog?.schemes.find((s) => s.id === form.schemeId), [catalog, form.schemeId]);
  const rows = useMemo(() => liveChecks(scheme, form), [scheme, form]);
  const live = Object.fromEntries(rows.map((r) => [r.id, r]));
  const text = useLiveText(catalog?.documents);
  const fmt = (n) => new Intl.NumberFormat('en-IN').format(n);

  // The result belongs to the form as it was when checked. Editing afterwards makes it stale.
  const stale = Boolean(result) && JSON.stringify(form) !== checkedForm;

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setValue = (key, value) => setForm((f) => ({ ...f, [key]: String(value) }));
  const aria = (key, hint) => ({
    id: key,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${key}-error` : hint ? `${key}-hint` : undefined
  });

  const toggleDoc = (docId) =>
    setForm((f) => ({
      ...f,
      documents: f.documents.includes(docId) ? f.documents.filter((d) => d !== docId) : [...f.documents, docId]
    }));

  // Radio-group keyboard pattern: arrows move the choice, and only the chosen tile is a tab stop.
  function onTileKeys(e) {
    const ids = catalog?.schemes.map((s) => s.id) ?? [];
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step || !ids.length) return;
    e.preventDefault();
    const group = e.currentTarget; // React clears currentTarget once the handler returns
    const next = ids[(ids.indexOf(form.schemeId) + step + ids.length) % ids.length];
    setForm((f) => ({ ...f, schemeId: next }));
    requestAnimationFrame(() => group.querySelector('[aria-checked="true"]')?.focus());
  }

  async function onCheck(e) {
    e?.preventDefault();
    if (checking) return;
    setChecking(true);
    setErrors({});
    setFormError(null);
    setSubmitError(null);
    try {
      const saved = await api.check(toPayload(form));
      setResult(saved);
      setCheckedForm(JSON.stringify(form));
      // Below 1180px the result sits under the form, so bring it into view.
      if (window.matchMedia('(max-width: 1180px)').matches) {
        requestAnimationFrame(() => document.getElementById('result-area')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
      }
    } catch (err) {
      setResult(null);
      if (err.message === 'network') setFormError(t('err.network'));
      else { setErrors(err.fields); setFormError(err.message); }
      // Take the person to the first problem instead of leaving it off screen.
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
    } finally {
      setChecking(false);
    }
  }

  // Ctrl or Cmd + Enter anywhere checks the application.
  useEffect(() => {
    const h = () => formRef.current?.requestSubmit();
    window.addEventListener('schemecheck:check', h);
    return () => window.removeEventListener('schemecheck:check', h);
  }, []);

  async function onSubmitApplication() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      setResult(await api.submit(result.id));
    } catch (err) {
      setSubmitError(err.message === 'network' ? t('err.network') : err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function loadSample(sample) {
    setForm(fromSample(sample.application));
    setFlash((n) => n + 1);
    setErrors({});
    setFormError(null);
    setResult(null);
  }

  // One tap on a finding: tick the missing document, or jump to the field that needs correcting.
  function fix(reason) {
    if (reason.code === 'MISSING_DOC') {
      setForm((f) => (f.documents.includes(reason.docId) ? f : { ...f, documents: [...f.documents, reason.docId] }));
      return;
    }
    const id = FIELD_FOR[reason.code];
    if (!id) return;
    if (id === 'incomeCertificateIssuedOn') setForm((f) => (f.documents.includes('income_certificate') ? f : { ...f, documents: [...f.documents, 'income_certificate'] }));
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const el = document.getElementById(id);
      el?.scrollIntoView({ block: 'center', behavior: 'auto' });
      el?.focus();
    }));
  }

  function clearForm() {
    const before = { form, result, checkedForm };
    setForm({ ...EMPTY, schemeId: form.schemeId });
    setErrors({});
    setFormError(null);
    setResult(null);
    toast.show({
      text: t('toast.cleared'), actionLabel: t('toast.undo'),
      onAction: () => { setForm(before.form); setResult(before.result); setCheckedForm(before.checkedForm); setFlash((n) => n + 1); }
    });
  }

  const showCertDate = form.documents.includes('income_certificate');
  const steps = [
    form.name.trim().length >= 2,
    /^\d{12}$/.test(form.nationalId),
    Boolean(form.dateOfBirth),
    form.residencyYears !== '',
    form.annualIncome !== '',
    form.documents.length > 0,
    ...(showCertDate ? [Boolean(form.incomeCertificateIssuedOn)] : [])
  ];
  const done = steps.filter(Boolean).length;
  const stage = result ? 3 : checking ? 1 : 0;

  // Companion controls for income and residency
  const sliderMax = scheme ? Math.ceil((scheme.maxIncome * 2) / 10000) * 10000 : 100000;
  const incomeNum = form.annualIncome === '' ? 0 : Number(form.annualIncome);
  const over = scheme && form.annualIncome !== '' && incomeNum > scheme.maxIncome;
  const years = form.residencyYears === '' ? 0 : Number(form.residencyYears);
  const hint = (r) => (r && r.state !== 'idle' ? { state: r.state, text: r.state === 'ok' ? t('hint.ok', { found: text(r.found) }) : t('hint.fail', { found: text(r.found), need: text(r.need).toLowerCase() }) } : null);
  const STAGES = [t('tracker.fill'), t('tracker.rules'), t('tracker.words')];

  return (
    <>
      <header className="hero">
        <div className="hero-copy">
          <h1>{t('hero.title')}</h1>
          <p className="lede">{t('hero.lede')}</p>
          <div className="samples" role="group" aria-label={t('hero.samplesLabel')}>
            <span className="samples-label">{t('hero.samples')}</span>
            {samples.map((s) => (
              <button key={s.label} type="button" className="chip-btn" title={s.hint} onClick={() => loadSample(s)}>
                {t(`sample.${s.label}`)}
              </button>
            ))}
          </div>
        </div>
        <ol className="tracker" aria-label={t('tracker.label')}>
          {STAGES.map((label, i) => (
            <li key={i} className="tracker-step" data-state={i < stage ? 'done' : i === stage ? 'active' : 'todo'}>
              <span className="tracker-node" aria-hidden="true" />
              <span className="tracker-label">{label}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="split">
        <form className="form" ref={formRef} onSubmit={onCheck} noValidate aria-label={t('form.label')}>
          <div className="progress" role="group" aria-label={t('progress.group')}>
            <div className="progress-text num">
              <span>{t('progress.text', { done, total: steps.length })}</span>
              {done === steps.length && <span className="progress-ready">{t('progress.ready')}</span>}
            </div>
            <div className="progress-track" role="progressbar" aria-label={t('progress.name')} aria-valuemin="0" aria-valuemax={steps.length} aria-valuenow={done}>
              <div className="progress-fill" style={{ transform: `scaleX(${done / steps.length})` }} />
            </div>
          </div>

          <section>
            <h2>{t('form.scheme')}</h2>
            <div className="tiles" role="radiogroup" aria-label={t('form.which')} onKeyDown={onTileKeys}>
              {catalog?.schemes.map((s) => (
                <button
                  key={s.id} type="button" role="radio" aria-checked={s.id === form.schemeId}
                  tabIndex={s.id === form.schemeId ? 0 : -1} className="tile" onClick={() => setForm((f) => ({ ...f, schemeId: s.id }))}
                >
                  <span className="tile-name">{names.scheme(s)}</span>
                  <span className="tile-sub">{names.summary(s)}</span>
                </button>
              ))}
            </div>
            {errors.schemeId && <p className="error">{errors.schemeId}</p>}
          </section>

          <section key={`a${flash}`} className={flash ? 'flash' : undefined}>
            <h2>{t('form.applicant')}</h2>
            <div className="grid-2">
              <Field id="name" label={t('form.name')} hint={t('form.nameHint')} error={errors.name}>
                <input {...aria('name', true)} value={form.name} onChange={set('name')} autoComplete="off" />
              </Field>
              <Field id="nationalId" label={t('form.id')} hint={t('form.idHint')} error={errors.nationalId}>
                <input {...aria('nationalId', true)} value={form.nationalId} onChange={set('nationalId')} inputMode="numeric" maxLength={14} autoComplete="off" className="num" />
              </Field>
              <Field id="dateOfBirth" label={t('form.dob')} error={errors.dateOfBirth} live={hint(live.age)}>
                <input {...aria('dateOfBirth')} type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
              </Field>
              <Field id="residencyYears" label={t('form.years')} hint={scheme && t('form.yearsHint', { min: scheme.minResidencyYears })} error={errors.residencyYears} live={hint(live.residency)}>
                <div className="stepper">
                  <button type="button" className="step-btn" aria-label={t('form.yearLess')} disabled={years <= 0} onClick={() => setValue('residencyYears', Math.max(0, years - 1))}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9" /></svg>
                  </button>
                  <input {...aria('residencyYears', true)} type="number" min="0" step="1" value={form.residencyYears} onChange={set('residencyYears')} className="num" />
                  <button type="button" className="step-btn" aria-label={t('form.yearMore')} onClick={() => setValue('residencyYears', years + 1)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" /></svg>
                  </button>
                </div>
              </Field>
              <div className="field field-wide">
                <label htmlFor="annualIncome">{t('form.income')}</label>
                <input {...aria('annualIncome', true)} type="number" min="0" step="1" value={form.annualIncome} onChange={set('annualIncome')} className="num" />
                <div className="slider" data-over={over || undefined}>
                  <div className="slider-track"><div className="slider-fill" style={{ transform: `scaleX(${Math.min(incomeNum / sliderMax, 1)})` }} /></div>
                  {scheme && <span className="slider-limit" style={{ left: `${(scheme.maxIncome / sliderMax) * 100}%` }} aria-hidden="true"><span>{t('form.limit', { limit: fmt(scheme.maxIncome) })}</span></span>}
                  <input type="range" min="0" max={sliderMax} step="1000" value={Math.min(incomeNum, sliderMax)} onChange={(e) => setValue('annualIncome', e.target.value)} aria-label={t('form.incomeAdjust')} tabIndex={-1} />
                </div>
                {errors.annualIncome ? <p className="error" id="annualIncome-error">{errors.annualIncome}</p>
                  : live.income?.state !== 'idle' && live.income ? <p className={`hint hint-live hint-${live.income.state}`} key={live.income.state}>{live.income.state === 'ok' ? t('form.incomeOk') : t('form.incomeOver', { limit: fmt(scheme.maxIncome) })}</p>
                  : <p className="hint">{t('form.incomeHint')}</p>}
              </div>
            </div>
          </section>

          <section key={`d${flash}`} className={flash ? 'flash' : undefined}>
            <h2>{t('form.docs')}</h2>
            <fieldset className="docs" aria-describedby={errors.documents ? 'documents-error' : undefined}>
              <legend className="visually-hidden">{t('form.docsLegend')}</legend>
              {scheme?.requiredDocuments.map((docId) => (
                <label key={docId} className="check">
                  <input type="checkbox" checked={form.documents.includes(docId)} onChange={() => toggleDoc(docId)} />
                  <svg className="check-box" width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <rect className="check-frame" x="1" y="1" width="18" height="18" rx="5" />
                    <path className="check-tick" d="M5.5 10.5l3 3 6-7" pathLength="1" />
                  </svg>
                  <span>{names.doc(docId, catalog.documents)}</span>
                </label>
              ))}
            </fieldset>
            {errors.documents && <p className="error" id="documents-error">{errors.documents}</p>}
            {showCertDate && (
              <Field id="incomeCertificateIssuedOn" label={t('form.certDate')} hint={t('form.certHint')} error={errors.incomeCertificateIssuedOn} live={hint(live.cert)}>
                <input {...aria('incomeCertificateIssuedOn', true)} type="date" value={form.incomeCertificateIssuedOn} onChange={set('incomeCertificateIssuedOn')} />
              </Field>
            )}
          </section>

          {formError && <p className="banner banner-bad" role="alert">{formError}</p>}
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={checking || !catalog}>
              {checking && <span className="spinner" aria-hidden="true" />}
              {checking ? t('btn.checking') : t('btn.check')}
            </button>
            <button className="btn btn-ghost" type="button" onClick={clearForm}>{t('btn.clear')}</button>
            <button className="btn btn-quiet" type="button" onClick={onOpenSaved}>{t('btn.saved')}</button>
          </div>
        </form>

        <div className="side" id="result-area">
          <ResultPanel
            result={result}
            catalog={catalog}
            checking={checking}
            stale={stale}
            submitting={submitting}
            submitError={submitError}
            onSubmit={onSubmitApplication}
            onFix={fix}
            onRecheck={() => formRef.current?.requestSubmit()}
          />
          <LiveRules scheme={scheme} rows={rows} docLabels={catalog?.documents} />
        </div>
      </div>
    </>
  );
}
