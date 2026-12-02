// Realistic cases for the rules and the policy citations, shared by the test and the report script.
// "Today" is fixed at 30 Nov 2026 so results never depend on the day this runs.
const meera = { name: 'Meera Nair', nationalId: '100000000001', dateOfBirth: '1958-03-14' };
const ecpDocs = ['identity_proof', 'age_proof', 'income_certificate', 'bank_passbook'];
const ecp = (over) => ({ schemeId: 'elder-care-pension', ...meera, annualIncome: 96000, residencyYears: 30, documents: ecpDocs, incomeCertificateIssuedOn: '2026-08-20', ...over });
const msc = (over) => ({ schemeId: 'merit-scholarship', name: 'Rohan Das', nationalId: '100000000002', dateOfBirth: '2003-07-21', annualIncome: 180000, residencyYears: 23, documents: ['identity_proof', 'income_certificate', 'marksheet', 'enrolment_letter'], incomeCertificateIssuedOn: '2026-10-01', ...over });
const fis = (over) => ({ schemeId: 'farm-input-subsidy', name: 'Kavita Yadav', nationalId: '100000000003', dateOfBirth: '1985-11-02', annualIncome: 120000, residencyYears: 12, documents: ['identity_proof', 'land_record', 'income_certificate', 'bank_passbook'], incomeCertificateIssuedOn: '2026-09-15', ...over });

export const cases = [
  { name: 'Complete application, eligible', input: ecp(), verdict: 'ready', codes: [] },
  { name: 'One required document missing', input: ecp({ documents: ['identity_proof', 'age_proof', 'income_certificate'] }), verdict: 'not_ready', codes: ['MISSING_DOC'] },
  { name: 'Name typed differently, expired certificate, no passbook', input: ecp({ name: 'Latha Deshmuk', nationalId: '100000000005', dateOfBirth: '1960-09-09', documents: ['identity_proof', 'age_proof', 'income_certificate'], incomeCertificateIssuedOn: '2025-06-02' }), verdict: 'not_ready', codes: ['INCOME_CERT_EXPIRED', 'MISSING_DOC', 'NAME_MISMATCH'] },
  { name: 'Income well above the limit', input: ecp({ name: 'Imran Sheikh', nationalId: '100000000004', dateOfBirth: '1951-01-30', annualIncome: 410000 }), verdict: 'ineligible', codes: ['INCOME_ABOVE_LIMIT'] },
  { name: 'Income exactly at the limit (edge)', input: ecp({ annualIncome: 150000 }), verdict: 'ready', codes: [] },
  { name: 'Income one above the limit (edge)', input: ecp({ annualIncome: 150001 }), verdict: 'ineligible', codes: ['INCOME_ABOVE_LIMIT'] },
  { name: 'Too young for the pension', input: ecp({ name: 'Arjun Rao', nationalId: '100000000006', dateOfBirth: '1990-05-05' }), verdict: 'ineligible', codes: ['AGE_BELOW_MIN'] },
  { name: 'Too old for the scholarship', input: msc({ name: 'Arjun Rao', nationalId: '100000000006', dateOfBirth: '1990-05-05' }), verdict: 'ineligible', codes: ['AGE_ABOVE_MAX'] },
  { name: 'Residency too short', input: msc({ residencyYears: 1 }), verdict: 'ineligible', codes: ['RESIDENCY_TOO_SHORT'] },
  { name: 'Income and residency both fail', input: msc({ annualIncome: 900000, residencyYears: 0 }), verdict: 'ineligible', codes: ['INCOME_ABOVE_LIMIT', 'RESIDENCY_TOO_SHORT'] },
  { name: 'Ineligible and missing documents together: ineligible wins', input: msc({ annualIncome: 900000, documents: ['identity_proof'] }), verdict: 'ineligible', codes: ['INCOME_ABOVE_LIMIT', 'MISSING_DOC', 'MISSING_DOC', 'MISSING_DOC'] },
  { name: 'ID not in the registry', input: ecp({ nationalId: '555555555555' }), verdict: 'not_ready', codes: ['IDENTITY_NOT_FOUND'] },
  { name: 'Date of birth differs from the record', input: ecp({ dateOfBirth: '1958-03-15' }), verdict: 'not_ready', codes: ['DOB_MISMATCH'] },
  { name: 'Certificate 365 days old (edge)', input: ecp({ incomeCertificateIssuedOn: '2025-11-30' }), verdict: 'ready', codes: [] },
  { name: 'Certificate 366 days old (edge)', input: ecp({ incomeCertificateIssuedOn: '2025-11-29' }), verdict: 'not_ready', codes: ['INCOME_CERT_EXPIRED'] },
  { name: 'Certificate ticked but no date', input: ecp({ incomeCertificateIssuedOn: null }), verdict: 'not_ready', codes: ['INCOME_CERT_DATE_MISSING'] },
  { name: 'Name with other case, spacing and a full stop', input: ecp({ name: '  meera   NAIR. ' }), verdict: 'ready', codes: [] },
  { name: 'Scholarship, complete', input: msc(), verdict: 'ready', codes: [] },
  { name: 'Farm subsidy, complete', input: fis(), verdict: 'ready', codes: [] },
  { name: 'Farm subsidy, land record missing', input: fis({ documents: ['identity_proof', 'income_certificate', 'bank_passbook'] }), verdict: 'not_ready', codes: ['MISSING_DOC'] }
];
