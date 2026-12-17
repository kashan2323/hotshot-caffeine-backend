import crypto from 'node:crypto';

/** Generates a HotShot order id in the same format the frontend uses. */
export function generateOrderId() {
  return `HSC-${crypto.randomInt(100000, 999999)}`;
}

/** Generates a short unique id like rev-lx3k2-a8f1. */
export function generateId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${crypto
    .randomBytes(3)
    .toString('hex')}`;
}

/** YYYY-MM-DD key in local server time. */
export function todayKey(date = new Date()) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Start and end Date objects for a YYYY-MM-DD key (local time). */
export function dayRange(dateKey) {
  const start = new Date(`${dateKey}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start, end };
}

export function isDateKey(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ''));
}

export function roundCurrency(value) {
  return Math.round(Number(value) || 0);
}

/**
 * Normalizes a phone number into one canonical format so the same customer
 * always matches their past orders, even if they type 0300..., +92 300..., etc.
 * Pakistani numbers become +92XXXXXXXXXX. Other numbers are kept as typed.
 */
export function normalizePhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return '';

  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  if (digits.startsWith('00')) digits = digits.slice(2);
  if (digits.startsWith('92') && digits.length >= 12) return `+${digits}`;
  if (digits.startsWith('0') && digits.length === 11) return `+92${digits.slice(1)}`;
  if (digits.startsWith('3') && digits.length === 10) return `+92${digits}`;

  return raw;
}

/** Regex that matches the last 10 digits, so older saved numbers still match. */
export function phoneMatchRegex(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (!digits) return null;
  return new RegExp(`${digits.slice(-10)}$`);
}

/** True when two phone numbers point to the same local number. */
export function samePhone(a, b) {
  const digits = (value) => String(value || '').replace(/\D/g, '').slice(-10);
  const left = digits(a);
  const right = digits(b);
  return Boolean(left) && left === right;
}

export function buildInitials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}
