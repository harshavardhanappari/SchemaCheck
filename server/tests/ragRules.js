// The generic rule text the engine sends for each code (no applicant figures), per scheme.
export const RULES_FOR_CODES = (s) => ({
  AGE_BELOW_MIN: `The applicant must be at least ${s.minAge} years old.`,
  INCOME_ABOVE_LIMIT: `Annual income must not exceed ${new Intl.NumberFormat('en-IN').format(s.maxIncome)}.`,
  RESIDENCY_TOO_SHORT: `The applicant must have lived in the scheme area for at least ${s.minResidencyYears} years.`,
  MISSING_DOC: 'A document is required with every application.',
  INCOME_CERT_EXPIRED: 'The income certificate must have been issued within the last 365 days.',
  NAME_MISMATCH: 'The name on the application must match the identity record exactly.'
});
