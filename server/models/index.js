import mongoose from 'mongoose';

const reasonSchema = new mongoose.Schema(
  { code: String, kind: String, docId: String, params: mongoose.Schema.Types.Mixed, message: String, fix: String, clauseId: String },
  { _id: false }
);


const applicationSchema = new mongoose.Schema(
  {
    schemeId: { type: String, required: true, index: true },
    // Anonymous session id of whoever made the check; applicants only ever see their own.
    ownerId: { type: String, index: true },
    // The same person and scheme (and date of birth) form one case; each recheck is a new version of it.
    caseKey: { type: String, index: true },
    version: { type: Number, default: 1 },
    // Only what the app needs later. The full ID is never stored, only its last four digits.
    applicant: {
      name: String,
      idLast4: String,
      dateOfBirth: String,
      annualIncome: Number,
      residencyYears: Number
    },
    documents: [String],
    incomeCertificateIssuedOn: String,
    verdict: { type: String, enum: ['ready', 'not_ready', 'ineligible'], required: true },
    // checked: result saved. submitted: applicant sent it on (only possible when verdict is ready).
    status: { type: String, enum: ['checked', 'submitted'], default: 'checked' },
    reasons: [reasonSchema],
    explanation: {
      mode: { type: String, enum: ['ai', 'template'] },
      summary: String,
      fallbackReason: String,
      items: [{ _id: false, code: String, text: String, clauseId: String, excerpt: String }]
    },
    submittedAt: Date
  },
  { timestamps: true }
);

const policyChunkSchema = new mongoose.Schema({
  schemeId: { type: String, required: true, index: true },
  clauseId: { type: String, required: true },
  text: { type: String, required: true },
  embedder: { type: String, required: true },
  embedding: { type: [Number], required: true }
});
policyChunkSchema.index({ schemeId: 1, clauseId: 1, embedder: 1 }, { unique: true });

export const Application = mongoose.models.Application ?? mongoose.model('Application', applicationSchema);
export const PolicyChunk = mongoose.models.PolicyChunk ?? mongoose.model('PolicyChunk', policyChunkSchema);
