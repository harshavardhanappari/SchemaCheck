import { readFileSync } from 'node:fs';
import { Router } from 'express';
import mongoose from 'mongoose';
import { Application } from '../models/index.js';
import { runCheck } from '../services/check.js';
import { checkSchema, fieldErrors } from '../validation/schemas.js';
import { DOCUMENT_LABELS, SCHEMES, getScheme } from '../rules/engine.js';

const samples = JSON.parse(readFileSync(new URL('../mocks/samples.json', import.meta.url), 'utf8'));

const toDto = (doc) => ({
  id: String(doc._id),
  schemeId: doc.schemeId,
  applicant: doc.applicant,
  documents: doc.documents,
  verdict: doc.verdict,
  status: doc.status,
  version: doc.version ?? 1,
  reasons: doc.reasons,
  explanation: doc.explanation,
  createdAt: doc.createdAt,
  submittedAt: doc.submittedAt ?? null
});

export function applicationsRouter({ embedder, llm, auth, now = () => new Date() }) {
  const r = Router();
  const badId = (req, res) => !mongoose.isValidObjectId(req.params.id) && res.status(400).json({ error: 'Invalid application id' });

  r.get('/schemes', (_req, res) => {
    res.json({ documents: DOCUMENT_LABELS, schemes: SCHEMES.map(({ clauses, ...s }) => s) });
  });
  r.get('/samples', (_req, res) => res.json(samples));

  r.post('/session', (req, res) => {
    const { role, pin } = req.body ?? {};
    if (role === 'applicant') return res.status(201).json(auth.issue('applicant'));
    if (role === 'reviewer') {
      if (!auth.pinOk(pin)) return res.status(403).json({ error: 'That PIN is not right' });
      return res.status(201).json(auth.issue('reviewer'));
    }
    res.status(400).json({ error: 'Role must be applicant or reviewer' });
  }
  );

  r.get('/applications', auth.need('applicant', 'reviewer'), async (req, res) => {
    const filter = req.session.role === 'reviewer' ? { status: 'submitted' } : { ownerId: req.session.cid };
    const docs = await Application.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json(docs.map(toDto));
  });

  r.get('/applications/:id', auth.need('applicant', 'reviewer'), async (req, res) => {
    if (badId(req, res)) return;
    const doc = await Application.findById(req.params.id).lean();
    const visible = doc && (req.session.role === 'reviewer' ? doc.status === 'submitted' : doc.ownerId === req.session.cid);
    if (!visible) return res.status(404).json({ error: 'Application not found' });
    res.json(toDto(doc));
  });

  r.get('/applications/:id/history', auth.need('applicant'), async (req, res) => {
    if (badId(req, res)) return;
    const doc = await Application.findById(req.params.id).lean();
    if (!doc || doc.ownerId !== req.session.cid) return res.status(404).json({ error: 'Application not found' });
    const versions = await Application.find({ ownerId: doc.ownerId, caseKey: doc.caseKey }).sort({ createdAt: 1 }).lean();
    res.json(versions.map((v) => ({
      id: String(v._id), version: v.version ?? 1, verdict: v.verdict, status: v.status, createdAt: v.createdAt,
      reasons: v.reasons.map(({ code, docId, params, message, fix }) => ({ code, docId, params, message, fix }))
    })));
  });

  r.post('/applications/check', auth.need('applicant'), async (req, res) => {
    const parsed = checkSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Check the highlighted fields', fields: fieldErrors(parsed.error) });
    const input = parsed.data;

    const scheme = getScheme(input.schemeId);
    if (!scheme) return res.status(400).json({ error: 'Check the highlighted fields', fields: { schemeId: 'Unknown scheme' } });
    const unknownDoc = input.documents.find((d) => !(d in DOCUMENT_LABELS));
    if (unknownDoc) return res.status(400).json({ error: 'Check the highlighted fields', fields: { documents: 'Unknown document type' } });

    const doc = await runCheck({ scheme, input, ownerId: req.session.cid, embedder, llm, now });
    res.status(201).json(toDto(doc));
  });

  r.post('/applications/:id/submit', auth.need('applicant'), async (req, res) => {
    if (badId(req, res)) return;
    const doc = await Application.findById(req.params.id);
    if (!doc || doc.ownerId !== req.session.cid) return res.status(404).json({ error: 'Application not found' });
    // The server enforces this, not the UI: only a verdict the engine gave as "ready" can be submitted.
    if (doc.verdict !== 'ready') return res.status(409).json({ error: 'Only a ready application can be submitted' });
    if (doc.status !== 'submitted') {
      doc.status = 'submitted';
      doc.submittedAt = now();
      await doc.save();
    }
    res.json(toDto(doc));
  });

  return r;
}
