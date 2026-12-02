const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const money = new Intl.NumberFormat('en-IN');

export const formatDate = (iso) => date.format(new Date(iso));
export const formatMoney = (n) => money.format(n);

export const VERDICT = {
  ready: { label: 'Ready to submit', tone: 'good' },
  not_ready: { label: 'Not ready yet', tone: 'warn' },
  ineligible: { label: 'Not eligible', tone: 'bad' }
};

const MS_PER_DAY = 86_400_000;

/** Age on a given day, counting a birthday only once it has happened. */
export function ageOn(iso, now = new Date()) {
  const dob = new Date(`${iso}T00:00:00Z`);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const before = now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  return before ? age - 1 : age;
}

export const daysSince = (iso, now = new Date()) => Math.floor((now - new Date(`${iso}T00:00:00Z`)) / MS_PER_DAY);

/**
 * Quick hints while typing, from the same scheme limits the server uses. They are only hints:
 * the server's rules engine still decides, and it also checks the identity registry.
 * Each row names its text by dictionary key so the interface can show it in either language.
 */
export function liveChecks(scheme, form, certMaxDays = 365) {
  if (!scheme) return [];
  const fmt = (n) => new Intl.NumberFormat('en-IN').format(n);
  const rows = [];

  const dob = form.dateOfBirth && !Number.isNaN(Date.parse(form.dateOfBirth)) ? ageOn(form.dateOfBirth) : null;
  rows.push({
    id: 'age', labelKey: 'live.age',
    need: scheme.maxAge ? ['need.ageRange', { min: scheme.minAge, max: scheme.maxAge }] : ['need.ageMin', { min: scheme.minAge }],
    state: dob === null ? 'idle' : dob >= scheme.minAge && (!scheme.maxAge || dob <= scheme.maxAge) ? 'ok' : 'fail',
    found: dob === null ? null : ['found.age', { age: dob }]
  });

  const income = form.annualIncome === '' ? null : Number(form.annualIncome);
  rows.push({
    id: 'income', labelKey: 'live.income', need: ['need.income', { max: fmt(scheme.maxIncome) }],
    state: income === null ? 'idle' : income <= scheme.maxIncome ? 'ok' : 'fail',
    found: income === null ? null : ['raw', { text: fmt(income) }]
  });

  const years = form.residencyYears === '' ? null : Number(form.residencyYears);
  rows.push({
    id: 'residency', labelKey: 'live.residency', need: ['need.residency', { min: scheme.minResidencyYears }],
    state: years === null ? 'idle' : years >= scheme.minResidencyYears ? 'ok' : 'fail',
    found: years === null ? null : [years === 1 ? 'found.year' : 'found.years', { n: years }]
  });

  const held = scheme.requiredDocuments.filter((d) => form.documents.includes(d)).length;
  rows.push({
    id: 'docs', labelKey: 'live.docs', need: ['docs.list', { ids: scheme.requiredDocuments }],
    state: held === 0 ? 'idle' : held === scheme.requiredDocuments.length ? 'ok' : 'warn',
    found: held === 0 ? null : ['found.docs', { n: held, total: scheme.requiredDocuments.length }]
  });

  if (form.documents.includes('income_certificate')) {
    const days = form.incomeCertificateIssuedOn ? daysSince(form.incomeCertificateIssuedOn) : null;
    rows.push({
      id: 'cert', labelKey: 'live.cert', need: ['need.cert', { days: certMaxDays }],
      state: days === null ? 'idle' : days <= certMaxDays ? 'ok' : 'fail',
      found: days === null ? null : ['found.cert', { n: days }]
    });
  }
  return rows;
}
