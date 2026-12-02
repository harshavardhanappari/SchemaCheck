import { useEffect, useState } from 'react';
import { reasonText, useLang, useNames } from './i18n.jsx';
import { ChevronIcon, VerdictGlyph } from './Icons.jsx';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';

function Reason({ reason, item, index, onFix, ctx, catalog }) {
  const { t, lang } = ctx;
  const text = reasonText(reason, ctx, catalog?.documents);
  const hi = lang === 'hi';
  const aiWords = !hi && item && item.text !== reason.fix ? item.text : null;
  const fixLabel = reason.code === 'MISSING_DOC' ? t('fix.have') : reason.kind === 'fixable' ? t('fix.edit') : null;
  return (
    <li className={`reason reason-${reason.kind}`} style={{ '--d': `${140 + index * 60}ms` }}>
      <p className="reason-found">{text.found}</p>
      <p className="reason-fix">{text.fix}</p>
      {aiWords && <p className="reason-words">{aiWords}</p>}
      <div className="reason-tools">
        {item?.excerpt && (
          <details className="cite">
            <summary>
              <ChevronIcon />
              {t('result.policy', { id: item.clauseId })}
            </summary>
            <blockquote lang="en">{item.excerpt}</blockquote>
            {hi && <p className="cite-note">{t('result.policyEn')}</p>}
          </details>
        )}
        {fixLabel && onFix && <button type="button" className="fix-btn" onClick={() => onFix(reason)}>{fixLabel}</button>}
      </div>
    </li>
  );
}

function plainSummary(result, scheme, ctx, catalog) {
  const { t } = ctx;
  const lines = [`${scheme}: ${t(`verdict.${result.verdict}`)}`, t(`summary.${result.verdict}`)];
  for (const r of result.reasons) {
    const x = reasonText(r, ctx, catalog?.documents);
    lines.push(`- ${x.found} ${x.fix}`);
  }
  return lines.join('\n');
}

export default function ResultPanel({ result, catalog, checking, stale, submitting, submitError, onSubmit, onFix, onRecheck }) {
  const lang = useLang();
  const { t } = lang;
  const names = useNames();
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Stop reading if the result changes or the panel goes away.
  useEffect(() => () => { if (canSpeak) window.speechSynthesis.cancel(); }, [result?.id]);

  if (checking) {
    return (
      <aside className="result" aria-label={t('result.label')} aria-live="polite" aria-busy="true">
        <div className="skeleton skeleton-title" />
        <div className="skeleton" />
        <div className="skeleton skeleton-short" />
        <div className="skeleton skeleton-gap" />
        <div className="skeleton" />
        <div className="skeleton skeleton-short" />
        <p className="skeleton-note">{t('result.wait')}</p>
        <span className="visually-hidden">{t('result.checking')}</span>
      </aside>
    );
  }

  if (!result) {
    return (
      <aside className="result result-empty" aria-label={t('result.label')} aria-live="polite">
        <h2>{t('result.none')}</h2>
        <p>{t('result.noneBody')}</p>
      </aside>
    );
  }

  const tone = { ready: 'good', not_ready: 'warn', ineligible: 'bad' }[result.verdict];
  const scheme = catalog?.schemes.find((s) => s.id === result.schemeId);
  const schemeName = scheme ? names.scheme(scheme) : result.schemeId;
  const items = new Map(result.explanation.items.map((i) => [i.code, i]));
  const submitted = result.status === 'submitted';
  const fixCount = result.reasons.length;
  const hi = lang.lang === 'hi';
  const summary = submitted ? t('summary.submitted') : hi ? t(`summary.${result.verdict}`) : result.explanation.summary;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainSummary(result, schemeName, lang, catalog));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const listen = () => {
    const synth = window.speechSynthesis;
    if (speaking) { synth.cancel(); setSpeaking(false); return; }
    const u = new SpeechSynthesisUtterance(plainSummary(result, schemeName, lang, catalog));
    u.lang = hi ? 'hi-IN' : 'en-IN';
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    synth.cancel();
    synth.speak(u);
    setSpeaking(true);
  };

  return (
    <aside className="result" aria-label={t('result.label')} data-tone={submitted ? 'good' : tone} data-stale={stale || undefined} aria-live="polite" key={result.id + result.status}>
      <div className={`verdict-row verdict-${submitted ? 'good' : tone}`}>
        <VerdictGlyph tone={submitted ? 'good' : tone} pulse={submitted} />
        <h2 className="verdict">{submitted ? t('verdict.submitted') : t(`verdict.${result.verdict}`)}</h2>
      </div>
      <p className="result-summary">{summary}</p>
      <p className="result-scheme">{schemeName} · {result.applicant.name}{result.version > 1 ? ` · #${result.version}` : ''}</p>

      {fixCount > 0 && (
        <>
          <h3>{result.verdict === 'ineligible' ? t('result.why') : t(fixCount === 1 ? 'result.fixOne' : 'result.fixMany', { n: fixCount })}</h3>
          <ol className="reasons">
            {result.reasons.map((r, i) => (
              <Reason key={`${r.code}-${r.docId ?? i}`} index={i} reason={r} item={items.get(r.code)} onFix={submitted ? null : onFix} ctx={lang} catalog={catalog} />
            ))}
          </ol>
        </>
      )}

      {stale && !submitted && <p className="stale-note" role="status">{t('result.stale')}</p>}

      <div className="result-actions">
        {result.verdict === 'ready' && !submitted && (
          <button className="btn btn-primary" onClick={onSubmit} disabled={submitting || stale}>
            {submitting && <span className="spinner" aria-hidden="true" />}
            {submitting ? t('result.submitting') : t('result.submit')}
          </button>
        )}
        {!submitted && (result.verdict !== 'ready' || stale) && (
          <button className={`btn ${stale ? 'btn-primary' : 'btn-ghost'}`} type="button" onClick={onRecheck}>{t('result.again')}</button>
        )}
      </div>
      {submitError && <p className="banner banner-bad" role="alert">{submitError}</p>}

      <div className="result-tools" role="group" aria-label={t('result.tools')}>
        {!submitted && result.verdict !== 'ready' && (
          <button className="btn btn-ghost btn-copy" type="button" onClick={copy} data-copied={copied || undefined}>
            <span className="copy-label">{copied ? t('result.copied') : t('result.copy')}</span>
          </button>
        )}
        {canSpeak && (
          <button className="btn btn-ghost" type="button" onClick={listen} aria-pressed={speaking}>{speaking ? t('result.stop') : t('result.listen')}</button>
        )}
        <button className="btn btn-ghost" type="button" onClick={() => window.print()}>{t('result.print')}</button>
      </div>

      {!submitted && (
        <p className="result-foot">
          {result.explanation.mode === 'ai' ? t('result.footAi') : t('result.footTemplate')}
          {result.explanation.fallbackReason && <> {t('result.footFallback', { reason: result.explanation.fallbackReason })}</>}
          {hi && <> {t('result.hiNote')}</>}
        </p>
      )}
    </aside>
  );
}
