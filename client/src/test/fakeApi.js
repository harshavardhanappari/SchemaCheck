// A small in-memory stand-in for the server, so the UI tests need no network or database.
export const catalog = {
  documents: { identity_proof: 'Identity proof', age_proof: 'Age proof', income_certificate: 'Income certificate', bank_passbook: 'Bank passbook', marksheet: 'Marksheet', enrolment_letter: 'Enrolment letter', land_record: 'Land record' },
  schemes: [
    { id: 'elder-care-pension', name: 'Elder Care Pension', summary: 'Monthly payment for residents aged 60 and over.', minAge: 60, maxAge: null, maxIncome: 150000, minResidencyYears: 5, requiredDocuments: ['identity_proof', 'age_proof', 'income_certificate', 'bank_passbook'] },
    { id: 'merit-scholarship', name: 'Merit Scholarship', summary: 'Yearly grant for students 17 to 25.', minAge: 17, maxAge: 25, maxIncome: 300000, minResidencyYears: 3, requiredDocuments: ['identity_proof', 'income_certificate', 'marksheet', 'enrolment_letter'] }
  ]
};

export const samples = [
  { label: 'Ready to submit', hint: 'h', application: { schemeId: 'elder-care-pension', name: 'Meera Nair', nationalId: '100000000001', dateOfBirth: '1958-03-14', annualIncome: 96000, residencyYears: 30, documents: ['identity_proof', 'age_proof', 'income_certificate', 'bank_passbook'], incomeCertificateIssuedOn: '2026-10-01' } },
  { label: 'Missing documents', hint: 'h', application: { schemeId: 'elder-care-pension', name: 'Meera Nair', nationalId: '100000000001', dateOfBirth: '1958-03-14', annualIncome: 96000, residencyYears: 30, documents: ['identity_proof'], incomeCertificateIssuedOn: null } }
];

const saved = (over) => ({
  id: 'a1', schemeId: 'elder-care-pension', applicant: { name: 'Meera Nair', idLast4: '0001', annualIncome: 96000, residencyYears: 30, dateOfBirth: '1958-03-14' }, documents: [], verdict: 'ready', status: 'checked',
  reasons: [], explanation: { mode: 'template', summary: 'Everything checks out. This application is ready to submit.', items: [] }, createdAt: '2026-11-30T10:00:00Z', submittedAt: null, version: 1, ...over
});

export const readyResult = saved({});
export const notReadyResult = saved({
  id: 'a2', verdict: 'not_ready',
  reasons: [{ code: 'MISSING_DOC', kind: 'fixable', docId: 'bank_passbook', params: { docId: 'bank_passbook' }, message: 'Bank passbook is missing.', fix: 'Add the bank passbook before submitting.', clauseId: 'ECP-5' }],
  explanation: { mode: 'template', summary: 'This application is not ready yet. Fix the items below, then check it again.', items: [{ code: 'MISSING_DOC', text: 'Add the bank passbook before submitting.', clauseId: 'ECP-5', excerpt: 'Documents. Every application needs four documents.' }] }
});
export const ineligibleResult = saved({
  id: 'a3', verdict: 'ineligible',
  reasons: [{ code: 'INCOME_ABOVE_LIMIT', kind: 'ineligible', params: { income: 410000, limit: 150000 }, message: 'Annual income 4,10,000 is above the limit of 1,50,000.', fix: 'Only correct the figure if it was entered wrongly.', clauseId: 'ECP-3' }],
  explanation: { mode: 'template', summary: 'This applicant does not meet the scheme rules, so submitting would be rejected.', items: [{ code: 'INCOME_ABOVE_LIMIT', text: 'Only correct the figure if it was entered wrongly.', clauseId: 'ECP-3', excerpt: 'Income. Annual household income must not exceed 150,000.' }] }
});

/** Installs a fetch that answers the app's /api calls. `routes` can override any of them. */
export const recheckResult = saved({ id: 'a4', version: 2 });
export const recheckHistory = [
  { id: 'a3x', version: 1, verdict: 'not_ready', status: 'checked', createdAt: '2026-11-30T09:00:00Z', reasons: [{ code: 'MISSING_DOC', docId: 'bank_passbook', params: { docId: 'bank_passbook' }, message: 'Bank passbook is missing.', fix: 'Add the bank passbook before submitting.' }] },
  { id: 'a4', version: 2, verdict: 'ready', status: 'checked', createdAt: '2026-11-30T10:00:00Z', reasons: [] }
];

/** A browser session as the server would have issued it, so tests start signed in. */
export function signedIn(role = 'applicant') {
  sessionStorage.setItem('schemecheck-session', JSON.stringify({ token: `fake-${role}`, role, expiresAt: Date.now() + 3_600_000 }));
}

export function installFetch(routes = {}) {
  const calls = [];
  const table = {
    'GET /api/schemes': () => [200, catalog],
    'GET /api/samples': () => [200, samples],
    'GET /api/applications': () => [200, [readyResult, notReadyResult, ineligibleResult]],
    'POST /api/session': (b) => (b.role === 'reviewer' && b.pin !== 'review-demo' ? [403, { error: 'That PIN is not right' }] : [201, { token: `fake-${b.role}`, role: b.role, expiresAt: Date.now() + 3_600_000 }]),
    ...routes
  };
  globalThis.fetch = async (url, init = {}) => {
    const key = `${init.method ?? 'GET'} ${url}`;
    calls.push({ key, body: init.body ? JSON.parse(init.body) : undefined });
    const handler = table[key] ?? (() => [404, { error: 'Not found' }]);
    const [status, body] = handler(init.body ? JSON.parse(init.body) : undefined);
    return { ok: status < 400, status, json: async () => body };
  };
  return calls;
}
