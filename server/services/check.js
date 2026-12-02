import { readFileSync } from 'node:fs';
import { Application } from '../models/index.js';
import { evaluate } from '../rules/engine.js';
import { explain } from '../rag/explain.js';

const registry = JSON.parse(readFileSync(new URL('../mocks/identityRegistry.json', import.meta.url), 'utf8'));
export const findIdentity = (nationalId) => registry.find((p) => p.nationalId === nationalId) ?? null;

/**
 * Runs one validated check end to end: rules, explanation, and saving. Used by the API route and by
 * the demo reset script, so both go through exactly the same path.
 */
export async function runCheck({ scheme, input, ownerId, embedder, llm, now }) {
  const documents = [...new Set(input.documents)];
  const { verdict, reasons } = evaluate(scheme, { ...input, documents }, findIdentity(input.nationalId), now());
  const explanation = await explain({ scheme, verdict, reasons, embedder, llm });

  const idLast4 = input.nationalId.slice(-4);
  const caseKey = `${scheme.id}:${idLast4}:${input.dateOfBirth}`;
  const version = (await Application.countDocuments({ ownerId, caseKey })) + 1;

  return Application.create({
    schemeId: scheme.id,
    ownerId,
    caseKey,
    version,
    applicant: { name: input.name, idLast4, dateOfBirth: input.dateOfBirth, annualIncome: input.annualIncome, residencyYears: input.residencyYears },
    documents,
    incomeCertificateIssuedOn: input.incomeCertificateIssuedOn ?? undefined,
    verdict,
    reasons,
    explanation
  });
}
