import { Fragment, useEffect, useState } from 'react';
import { api } from './api.js';
import { reasonText, useLang, useNames } from './i18n.jsx';
import { formatDate } from './format.js';
import { ChevronIcon } from './Icons.jsx';

const TONE = { ready: 'good', not_ready: 'warn', ineligible: 'bad' };
const key = (r) => `${r.code}:${r.docId ?? ''}`;

/** What changed between one check and the one before it, from their findings. */
function diff(history, id) {
  const i = history.findIndex((h) => h.id === id);
  if (i < 1) return null;
  const prev = history[i - 1];
  const cur = history[i];
  const was = new Map(prev.reasons.map((r) => [key(r), r]));
  const now = new Map(cur.reasons.map((r) => [key(r), r]));
  return {
    v: prev.version,
    fixed: [...was].filter(([k]) => !now.has(k)).map(([, r]) => r),
    still: [...now].filter(([k]) => was.has(k)).map(([, r]) => r),
    added: [...now].filter(([k]) => !was.has(k)).map(([, r]) => r)
  };
}

function History({ history, id, ctx, docLabels }) {
  const { t } = ctx;
  const d = diff(history, id);
  const label = (r) => reasonText(r, ctx, docLabels).found;
  return (
    <div className="history">
      <h3>{t('history.title')}</h3>
      <ol className="history-list">
        {history.map((h) => (
          <li key={h.id} className={h.id === id ? 'history-now' : undefined}>
            <span className={`pill pill-${TONE[h.verdict]}`}>{t(`verdict.${h.verdict}`)}</span>
            <span>{t('history.item', { v: h.version, verdict: '' }).replace(/:\s*$/, '')}</span>
            {h.reasons.length > 0 && <span className="muted">{t('history.open', { n: h.reasons.length })}</span>}
          </li>
        ))}
      </ol>
      {d && (
        <ul className="diff">
          {d.fixed.length > 0 && <li className="diff-fixed">{t('history.fixed', { v: d.v, items: d.fixed.map(label).join(' ') })}</li>}
          {d.still.length > 0 && <li className="diff-still">{t('history.still', { items: d.still.map(label).join(' ') })}</li>}
          {d.added.length > 0 && <li className="diff-new">{t('history.new', { items: d.added.map(label).join(' ') })}</li>}
          {!d.fixed.length && !d.still.length && !d.added.length && <li>{t('history.none', { v: d.v })}</li>}
        </ul>
      )}
    </div>
  );
}

export default function SavedScreen({ catalog, reviewer = false }) {
  const ctx = useLang();
  const { t } = ctx;
  const names = useNames();
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);
  const [filter, setFilter] = useState('all');
  const [histories, setHistories] = useState({});

  const load = () => {
    setError(null);
    api.applications().then(setRows).catch((e) => setError(e.message === 'network' ? t('err.network') : e.message));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = (a) => {
    const next = open === a.id ? null : a.id;
    setOpen(next);
    // History only exists once an application has been rechecked.
    if (next && !reviewer && a.version > 1 && !histories[a.id]) {
      api.history(a.id).then((h) => setHistories((m) => ({ ...m, [a.id]: h }))).catch(() => {});
    }
  };

  const counts = rows ? rows.reduce((m, a) => ({ ...m, [a.verdict]: (m[a.verdict] ?? 0) + 1 }), { all: rows.length }) : {};
  const shown = rows ? rows.filter((a) => filter === 'all' || a.verdict === filter) : [];
  const FILTERS = ['all', 'ready', 'not_ready', 'ineligible'];
  const schemeName = (id) => { const s = catalog?.schemes.find((x) => x.id === id); return s ? names.scheme(s) : id; };

  return (
    <>
      <header className="title-row">
        <div>
          <h1>{t(reviewer ? 'review.title' : 'saved.title')}</h1>
          <p className="lede">{t(reviewer ? 'review.lede' : 'saved.lede')}</p>
        </div>
        <button className="btn btn-ghost" onClick={load} type="button">{t('saved.refresh')}</button>
      </header>

      {error && <p className="banner banner-bad" role="alert">{error}</p>}
      {!rows && !error && (
        <div className="table-wrap" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton skeleton-row" style={{ '--d': `${i * 80}ms` }} />)}
        </div>
      )}

      {rows && !reviewer && (
        <div className="filters" role="group" aria-label={t('saved.filter')}>
          {FILTERS.map((id) => (
            <button key={id} type="button" className="filter" aria-pressed={filter === id} onClick={() => { setFilter(id); setOpen(null); }}>
              {t(`filter.${id}`)} <span className="filter-count num">{counts[id] ?? 0}</span>
            </button>
          ))}
        </div>
      )}

      {rows && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">{t('col.applicant')}</th>
                <th scope="col">{t('col.scheme')}</th>
                <th scope="col">{t('col.result')}</th>
                <th scope="col">{t('col.status')}</th>
                <th scope="col" className="r">{t('col.checked')}</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((a, i) => {
                const isOpen = open === a.id;
                return (
                  <Fragment key={a.id}>
                    <tr className={`row${isOpen ? ' row-open' : ''}`} style={{ '--i': Math.min(i, 8) }}>
                      <td>
                        <button className="row-toggle" aria-expanded={isOpen} aria-controls={`detail-${a.id}`} onClick={() => toggle(a)}>
                          <ChevronIcon />
                          <span>
                            <span className="cell-main">{a.applicant.name}{a.version > 1 ? ` · #${a.version}` : ''}</span>
                            <span className="cell-sub num">{t('saved.idEnding', { n: a.applicant.idLast4 })}</span>
                          </span>
                        </button>
                      </td>
                      <td>{schemeName(a.schemeId)}</td>
                      <td><span className={`pill pill-${TONE[a.verdict]}`}>{t(`verdict.${a.verdict}`)}</span></td>
                      <td>{a.status === 'submitted' ? t('saved.submitted') : <span className="muted">{t('saved.notSubmitted')}</span>}</td>
                      <td className="r num">{formatDate(a.createdAt)}</td>
                    </tr>
                    <tr className="detail-row">
                      <td colSpan="5">
                        <div className="expand" data-open={isOpen} id={`detail-${a.id}`} role="region" aria-label={t('saved.findings', { name: a.applicant.name })} inert={!isOpen ? '' : undefined}>
                          <div className="expand-inner">
                            {reviewer && (
                              <div className="detail-meta">
                                <p>{t('saved.details', { income: new Intl.NumberFormat('en-IN').format(a.applicant.annualIncome), years: a.applicant.residencyYears, dob: a.applicant.dateOfBirth })}</p>
                                <p>{t('saved.docsHeld', { docs: a.documents.map((d) => names.doc(d, catalog?.documents)).join(', ') || '–' })}</p>
                              </div>
                            )}
                            {a.reasons.length === 0 ? (
                              <p className="detail-ok">{t('saved.noProblems')}</p>
                            ) : (
                              <ul className="detail-list">
                                {a.reasons.map((r, k) => {
                                  const x = reasonText(r, ctx, catalog?.documents);
                                  return (
                                    <li key={`${r.code}-${k}`}>
                                      <span className="detail-found">{x.found}</span>
                                      <span className="detail-fix">{x.fix}</span>
                                    </li>
                                  );
                                })}
                              </ul>
                            )}
                            {histories[a.id] && <History history={histories[a.id]} id={a.id} ctx={ctx} docLabels={catalog?.documents} />}
                          </div>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
              {shown.length === 0 && (
                <tr><td colSpan="5" className="empty-row">{rows.length === 0 ? t(reviewer ? 'saved.emptyReview' : 'saved.empty') : t('saved.noMatch')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
