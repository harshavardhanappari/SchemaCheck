import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { ingest } from '../rag/ingest.js';
import { hashEmbedder } from '../rag/embed.js';

export const NOW = new Date('2026-11-30T09:00:00Z');

export async function startDb() {
  const mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri('schemecheck-test'));
  await ingest(hashEmbedder);
  return async () => {
    await mongoose.disconnect();
    await mongod.stop();
  };
}

export const validApplication = (over = {}) => ({
  schemeId: 'elder-care-pension',
  name: 'Meera Nair',
  nationalId: '100000000001',
  dateOfBirth: '1958-03-14',
  annualIncome: 96000,
  residencyYears: 30,
  documents: ['identity_proof', 'age_proof', 'income_certificate', 'bank_passbook'],
  incomeCertificateIssuedOn: '2026-08-20',
  ...over
});
