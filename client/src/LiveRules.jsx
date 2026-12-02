import { useLang, useNames } from './i18n.jsx';

// Rules at a glance. Each row flips as the form is filled in, so the applicant sees problems while typing.
const MARKS = {
  idle: <circle cx="10" cy="10" r="3" />,
  ok: <path d="M5.5 10.5l3 3 6-7" />,
  fail: <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" />,
  warn: <path d="M6 10h8" />
};

/** Turns a [key, params] pair from liveChecks into text in the current language. */
export function useLiveText(docLabels) {
  const { t } = useLang();
  const names = useNames();
  return ([key, params]) => {
    if (key === 'raw') return params.text;
    if (key === 'docs.list') return params.ids.map((d) => names.doc(d, docLabels)).join(', ');
    return t(key, params);
  };
}

export default function LiveRules({ scheme, rows, docLabels }) {
  const { t } = useLang();
  const names = useNames();
  const text = useLiveText(docLabels);
  if (!scheme) return null;
  return (
    <section className="live" aria-label={t('live.title', { scheme: names.scheme(scheme) })}>
      <h2>{t('live.title', { scheme: names.scheme(scheme) })}</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.id} className="live-row" data-state={r.state}>
            <svg className="live-mark" width="22" height="22" viewBox="0 0 20 20" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <g key={r.state} className="live-mark-in">{MARKS[r.state]}</g>
            </svg>
            <div>
              <div className="live-label">{t(r.labelKey)}</div>
              <div className="live-need">{text(r.need)}</div>
              {r.found && <div className="live-found num">{text(r.found)}</div>}
            </div>
          </li>
        ))}
      </ul>
      <p className="live-note">{t('live.note')}</p>
    </section>
  );
}
