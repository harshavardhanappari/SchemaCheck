import { z } from 'zod';

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD')
  .refine((s) => !Number.isNaN(Date.parse(`${s}T00:00:00Z`)), 'Not a real date');

export const checkSchema = z
  .object({
    schemeId: z.string().min(1, 'Choose a scheme'),
    name: z
      .string()
      .trim()
      .min(2, 'Enter the full name')
      .max(80, 'Name is too long')
      .regex(/^[\p{L}\p{M} .'-]+$/u, 'Name can only contain letters, spaces, . \' and -'),
    nationalId: z.string().regex(/^\d{12}$/, 'ID must be exactly 12 digits'),
    dateOfBirth: isoDate.refine((s) => new Date(`${s}T00:00:00Z`) <= new Date(), 'Date of birth cannot be in the future'),
    annualIncome: z.number({ invalid_type_error: 'Enter a number' }).min(0, 'Income cannot be negative').max(1e9, 'Income is too large'),
    residencyYears: z.number({ invalid_type_error: 'Enter a number' }).int('Use whole years').min(0, 'Cannot be negative').max(120, 'Too large'),
    documents: z.array(z.string().max(40)).max(20),
    incomeCertificateIssuedOn: isoDate
      .refine((s) => new Date(`${s}T00:00:00Z`) <= new Date(), 'Issue date cannot be in the future')
      .nullish()
  })
  .strict();

/** Flattens zod issues into { field: message } for the UI. */
export function fieldErrors(error) {
  const out = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    out[key] ??= issue.message;
  }
  return out;
}
