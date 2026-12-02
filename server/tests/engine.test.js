import { describe, expect, it } from 'vitest';
import { ageOn, evaluate, getScheme } from '../rules/engine.js';
import { NOW, validApplication } from './helpers.js';

const scheme = getScheme('elder-care-pension');
const meera = { nationalId: '100000000001', name: 'Meera Nair', dateOfBirth: '1958-03-14' };
const codes = (r) => r.reasons.map((x) => x.code);

describe('rules engine', () => {
  it('eligible applicant with every document is ready', () => {
    const r = evaluate(scheme, validApplication(), meera, NOW);
    expect(r.verdict).toBe('ready');
    expect(r.reasons).toEqual([]);
  });

  it('missing income certificate is not_ready with MISSING_DOC', () => {
    const app = validApplication({ documents: ['identity_proof', 'age_proof', 'bank_passbook'] });
    const r = evaluate(scheme, app, meera, NOW);
    expect(r.verdict).toBe('not_ready');
    expect(r.reasons[0]).toMatchObject({ code: 'MISSING_DOC', docId: 'income_certificate', kind: 'fixable' });
  });

  it('income above the limit is ineligible', () => {
    const r = evaluate(scheme, validApplication({ annualIncome: 150001 }), meera, NOW);
    expect(r.verdict).toBe('ineligible');
    expect(codes(r)).toContain('INCOME_ABOVE_LIMIT');
  });

  it('income exactly at the limit is accepted', () => {
    expect(evaluate(scheme, validApplication({ annualIncome: 150000 }), meera, NOW).verdict).toBe('ready');
  });

  it('an ID that is not in the registry gives IDENTITY_NOT_FOUND', () => {
    const r = evaluate(scheme, validApplication({ nationalId: '999999999999' }), null, NOW);
    expect(r.verdict).toBe('not_ready');
    expect(codes(r)).toEqual(['IDENTITY_NOT_FOUND']);
  });

  it('a name that differs from the registry gives NAME_MISMATCH, ignoring case and punctuation', () => {
    expect(codes(evaluate(scheme, validApplication({ name: 'Meera Nayar' }), meera, NOW))).toContain('NAME_MISMATCH');
    expect(evaluate(scheme, validApplication({ name: 'meera  NAIR.' }), meera, NOW).verdict).toBe('ready');
  });

  it('an income certificate over 365 days old is INCOME_CERT_EXPIRED', () => {
    const r = evaluate(scheme, validApplication({ incomeCertificateIssuedOn: '2025-11-01' }), meera, NOW);
    expect(codes(r)).toEqual(['INCOME_CERT_EXPIRED']);
    expect(evaluate(scheme, validApplication({ incomeCertificateIssuedOn: '2025-11-30' }), meera, NOW).verdict).toBe('ready');
  });

  it('ineligibility outranks fixable problems', () => {
    const r = evaluate(scheme, validApplication({ annualIncome: 999999, documents: [] }), meera, NOW);
    expect(r.verdict).toBe('ineligible');
  });

  it('computes age on the day, not by year difference', () => {
    expect(ageOn('1966-12-01', NOW)).toBe(59);
    expect(ageOn('1966-11-30', NOW)).toBe(60);
  });

  it('applies the scholarship upper age bound', () => {
    const sch = getScheme('merit-scholarship');
    const r = evaluate(sch, validApplication({ schemeId: sch.id, dateOfBirth: '1990-01-01', documents: sch.requiredDocuments }), null, NOW);
    expect(codes(r)).toContain('AGE_ABOVE_MAX');
  });
});
