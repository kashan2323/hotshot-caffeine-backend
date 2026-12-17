import app from '../src/app.js';
import mongoose from '../src/config/db.js';
import { connectDatabase } from '../src/config/db.js';

let connecting;

async function ensureDb() {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = connectDatabase().catch((err) => {
      connecting = null;
      throw err;
    });
  }
  await connecting;
}

export default async function handler(req, res) {
  await ensureDb();
  return app(req, res);
}
