import dns from 'node:dns';
import mongoose from 'mongoose';

/**
 * Connects Mongoose to `uri`. When Node's c-ares resolver defaults to an unreachable local DNS
 * server (e.g. 127.0.0.1 on Windows) and fails `mongodb+srv://` SRV lookups, falls back to
 * public DNS servers and retries.
 */
export async function connectMongo(uri, options = {}) {
  try {
    await mongoose.connect(uri, options);
  } catch (err) {
    if (err.syscall !== 'querySrv' || !String(uri).startsWith('mongodb+srv://')) throw err;
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    await mongoose.connect(uri, options);
  }
}
