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
  try {
    await ensureDb();
    return app(req, res);
  } catch (err) {
    console.error('Serverless handler error:', err);
    const message = err?.message || 'Internal server error';
    return res.status(500).json({ ok: false, message, code: 'FUNCTION_ERROR' });
  }
}
