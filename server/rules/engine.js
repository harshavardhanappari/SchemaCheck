import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('./schemes.json', import.meta.url), 'utf8'));

export const DOCUMENT_LABELS = config.documents;
export const SCHEMES = config.schemes;
export const getScheme = (id) => SCHEMES.find((s) => s.id === id) ?? null;

const MS_PER_DAY = 86_400_000;
const fmt = (n) => new Intl.NumberFormat('en-IN').format(n);
const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/\s+/g, ' ').trim();

export function ageOn(dateOfBirth, now) {
  const dob = new Date(`${dateOfBirth}T00:00:00Z`);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < dob.getUTCMonth() ||
    (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  return beforeBirthday ? age - 1 : age;
}

/**
 * Pure and deterministic: the same input always gives the same verdict.
 * `kind` is 'ineligible' when no paperwork fixes it, 'fixable' when the applicant can act.
 * `rule` is the generic rule text with no applicant figures; it is the only part sent to the LLM.
 */
export function evaluate(scheme, application, identity, now = new Date()) {
  const reasons = [];
  const add = (r) => reasons.push({ ...r, clauseId: scheme.clauses[r.code] ?? null });

  if (!identity) {
    add({
      code: 'IDENTITY_NOT_FOUND', kind: 'fixable',
      params: {},
      message: 'This ID number was not found in the identity registry.',
      fix: 'Re-check the 12-digit ID number against the identity document.',
      rule: 'The applicant must match a record in the identity registry.'
    });
  } else {
    if (norm(identity.name) !== norm(application.name)) {
      add({
        code: 'NAME_MISMATCH', kind: 'fixable', params: { name: application.name },
        message: `The name "${application.name}" does not match the identity record.`,
        fix: 'Use the name exactly as it appears on the identity document.',
        rule: 'The name on the application must match the identity record exactly.'
      });
    }
    if (identity.dateOfBirth !== application.dateOfBirth) {
      add({
        code: 'DOB_MISMATCH', kind: 'fixable', params: {},
        message: 'The date of birth does not match the identity record.',
        fix: 'Correct the date of birth to match the identity document.',
        rule: 'The date of birth on the application must match the identity record exactly.'
      });
    }
  }

  const age = ageOn(application.dateOfBirth, now);
  if (age < scheme.minAge) {
    add({
      code: 'AGE_BELOW_MIN', kind: 'ineligible', params: { age, min: scheme.minAge },
      message: `Age ${age} is below the minimum of ${scheme.minAge}.`,
      fix: 'This scheme cannot be applied for until the minimum age is reached.',
      rule: `The applicant must be at least ${scheme.minAge} years old.`
    });
  } else if (scheme.maxAge !== null && age > scheme.maxAge) {
    add({
      code: 'AGE_ABOVE_MAX', kind: 'ineligible', params: { age, max: scheme.maxAge },
      message: `Age ${age} is above the maximum of ${scheme.maxAge}.`,
      fix: 'This scheme is closed to applicants above the maximum age.',
      rule: `The applicant must be at most ${scheme.maxAge} years old.`
    });
  }

  if (application.annualIncome > scheme.maxIncome) {
    add({
      code: 'INCOME_ABOVE_LIMIT', kind: 'ineligible', params: { income: application.annualIncome, limit: scheme.maxIncome },
      message: `Annual income ${fmt(application.annualIncome)} is above the limit of ${fmt(scheme.maxIncome)}.`,
      fix: 'Only correct the figure if it was entered wrongly; otherwise this scheme does not apply.',
      rule: `Annual income must not exceed ${fmt(scheme.maxIncome)}.`
    });
  }

  if (application.residencyYears < scheme.minResidencyYears) {
    add({
      code: 'RESIDENCY_TOO_SHORT', kind: 'ineligible', params: { years: application.residencyYears, min: scheme.minResidencyYears },
      message: `${application.residencyYears} years of residency is below the minimum of ${scheme.minResidencyYears}.`,
      fix: 'Apply again once the residency period is complete.',
      rule: `The applicant must have lived in the scheme area for at least ${scheme.minResidencyYears} years.`
    });
  }

  const held = new Set(application.documents);
  for (const docId of scheme.requiredDocuments) {
    if (!held.has(docId)) {
      add({
        code: 'MISSING_DOC', kind: 'fixable', docId, params: { docId },
        message: `${DOCUMENT_LABELS[docId]} is missing.`,
        fix: `Add the ${DOCUMENT_LABELS[docId].toLowerCase()} before submitting.`,
        rule: `A ${DOCUMENT_LABELS[docId].toLowerCase()} is required with every application.`
      });
    }
  }

  if (held.has('income_certificate')) {
    const issued = application.incomeCertificateIssuedOn;
    if (!issued) {
      add({
        code: 'INCOME_CERT_DATE_MISSING', kind: 'fixable', params: {},
        message: 'The income certificate has no issue date.',
        fix: 'Enter the date printed on the income certificate.',
        rule: `The income certificate must have been issued within the last ${config.incomeCertificateMaxAgeDays} days.`
      });
    } else {
      const days = Math.floor((now - new Date(`${issued}T00:00:00Z`)) / MS_PER_DAY);
      if (days > config.incomeCertificateMaxAgeDays) {
        add({
          code: 'INCOME_CERT_EXPIRED', kind: 'fixable', params: { days, limit: config.incomeCertificateMaxAgeDays },
          message: `The income certificate is ${days} days old; the limit is ${config.incomeCertificateMaxAgeDays}.`,
          fix: 'Get a new income certificate and enter its issue date.',
          rule: `The income certificate must have been issued within the last ${config.incomeCertificateMaxAgeDays} days.`
        });
      }
    }
  }

  const verdict = reasons.some((r) => r.kind === 'ineligible')
    ? 'ineligible'
    : reasons.length
      ? 'not_ready'
      : 'ready';
  return { verdict, reasons, age };
}
