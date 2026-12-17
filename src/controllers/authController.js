import Customer from '../models/Customer.js';
import OtpCode from '../models/OtpCode.js';
import Setting from '../models/Setting.js';
import env from '../config/env.js';
import { signToken } from '../middleware/auth.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { sendOtpSms, getSmsProviderName } from '../services/smsService.js';
import { normalizePhone, phoneMatchRegex } from '../utils/helpers.js';

/**
 * POST /api/auth/admin/login
 * Body: { pin }
 */
export const adminLogin = asyncHandler(async (req, res) => {
  const { pin } = req.body;
  if (!pin) throw ApiError.badRequest('Admin PIN is required.');

  const settings = await Setting.findOne({ key: 'store' }).select('+adminPinHash');
  const store = settings || (await Setting.getSingleton());

  const valid = await store.verifyPin(pin);
  if (!valid) throw ApiError.unauthorized('Incorrect admin PIN.');

  const token = signToken({ role: 'admin', sub: 'admin' });

  return sendSuccess(
    res,
    {
      token,
      admin: { role: 'admin' },
      settings: store.toJSON(),
    },
    200,
    'Admin login successful.',
  );
});

/** GET /api/auth/admin/me */
export const adminMe = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  return sendSuccess(res, {
    admin: { role: 'admin' },
    settings,
  });
});

function isValidPhone(phone) {
  return /^[+\d][\d\s\-()]{6,24}$/.test(String(phone || '').trim());
}

/** Finds a customer by phone number in any saved format (spaces, 0-prefix, +92). */
async function findCustomerByPhone(phone) {
  const regex = phoneMatchRegex(phone);
  if (!regex) return null;
  return Customer.findOne({ phone: regex });
}

/**
 * POST /api/auth/customer/request-otp
 * Body: { phone, name? }
 * Sends an OTP to the customer's phone number for login.
 */
export const requestCustomerOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const name = String(req.body.name || '').trim();

  if (!phone || !isValidPhone(phone)) {
    throw ApiError.badRequest('A valid phone number is required.');
  }

  const existing = await findCustomerByPhone(phone);
  if (!existing && !name) {
    throw ApiError.badRequest('Name is required for a new customer.');
  }

  // Basic cooldown: avoid spamming OTPs (60 seconds)
  const recent = await OtpCode.findOne({ phone, consumedAt: null }).sort({ createdAt: -1 });
  if (recent && recent.createdAt && Date.now() - recent.createdAt.getTime() < 60 * 1000) {
    const wait = Math.ceil((60 * 1000 - (Date.now() - recent.createdAt.getTime())) / 1000);
    throw ApiError.badRequest(`Please wait ${wait} seconds before requesting another OTP.`);
  }

  const code = OtpCode.generateCode();
  const codeHash = OtpCode.hashCode(phone, code);
  const expiresAt = new Date(Date.now() + env.otpExpiresMinutes * 60 * 1000);

  // Invalidate previous unused OTPs for this phone
  await OtpCode.updateMany({ phone, consumedAt: null }, { $set: { consumedAt: new Date() } });

  await OtpCode.create({ phone, codeHash, expiresAt });

  let smsResult;
  try {
    smsResult = await sendOtpSms({ phone, code, name });
  } catch (error) {
    // If SMS sending fails, remove the OTP so user can retry cleanly.
    await OtpCode.deleteMany({ phone, codeHash });
    throw ApiError.badRequest(error.message || 'Could not send OTP. Please try again.');
  }

  const provider = getSmsProviderName();
  const payload = {
    phone,
    expiresInMinutes: env.otpExpiresMinutes,
    provider,
    // In console/dev mode we return the code so local testing works without SMS.
    ...(smsResult?.devCode ? { devCode: smsResult.devCode } : {}),
  };

  const message =
    provider === 'console'
      ? `OTP generated (dev mode). Use the code shown to log in.${smsResult?.devCode ? '' : ''}`
      : 'OTP sent to your phone number.';

  return sendSuccess(res, payload, 200, message);
});

/**
 * POST /api/auth/customer/verify-otp
 * Body: { phone, otp, name? }
 * Verifies OTP and logs the customer in (creates account if new).
 */
export const verifyCustomerOtp = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const otp = String(req.body.otp || '').trim();
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();

  if (!phone || !isValidPhone(phone)) {
    throw ApiError.badRequest('A valid phone number is required.');
  }
  if (!/^\d{6}$/.test(otp)) {
    throw ApiError.badRequest('Please enter the 6-digit OTP code.');
  }

  const record = await OtpCode.findOne({ phone, consumedAt: null }).sort({ createdAt: -1 });
  if (!record) {
    throw ApiError.badRequest('OTP not found or expired. Please request a new code.');
  }

  if (record.expiresAt.getTime() < Date.now()) {
    record.consumedAt = new Date();
    await record.save();
    throw ApiError.badRequest('OTP has expired. Please request a new code.');
  }

  if (record.attempts >= 5) {
    record.consumedAt = new Date();
    await record.save();
    throw ApiError.badRequest('Too many incorrect attempts. Please request a new code.');
  }

  const expectedHash = OtpCode.hashCode(phone, otp);
  if (expectedHash !== record.codeHash) {
    record.attempts += 1;
    await record.save();
    throw ApiError.badRequest('Incorrect OTP code. Please try again.');
  }

  record.consumedAt = new Date();
  await record.save();

  let customer = await findCustomerByPhone(phone);
  if (!customer) {
    if (!name) throw ApiError.badRequest('Name is required for a new customer.');
    customer = await Customer.create({
      phone,
      name,
      email,
      lastLoginAt: new Date(),
    });
  } else {
    customer.phone = phone;
    customer.lastLoginAt = new Date();
    if (name) customer.name = name;
    if (email) customer.email = email;
    await customer.save();
  }

  const token = signToken({ role: 'customer', sub: customer._id.toString() });

  return sendSuccess(res, { token, customer }, 200, 'Customer login successful.');
});

/**
 * POST /api/auth/customer/login
 * Body: { phone, name?, email? }
 * Legacy phone-first login (kept for compatibility).
 */
export const customerLogin = asyncHandler(async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();

  if (!phone) throw ApiError.badRequest('Phone number is required.');

  let customer = await findCustomerByPhone(phone);
  if (!customer) {
    if (!name) throw ApiError.badRequest('Name is required for a new customer.');
    customer = await Customer.create({
      phone,
      name,
      email,
      lastLoginAt: new Date(),
    });
  } else {
    customer.phone = phone;
    customer.lastLoginAt = new Date();
    if (name) customer.name = name;
    if (email) customer.email = email;
    await customer.save();
  }

  const token = signToken({ role: 'customer', sub: customer._id.toString() });

  return sendSuccess(
    res,
    { token, customer },
    200,
    'Customer login successful.',
  );
});

/** GET /api/auth/customer/me */
export const customerMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { customer: req.customer });
});

/** PATCH /api/auth/customer/me */
export const updateCustomerProfile = asyncHandler(async (req, res) => {
  const allowed = ['name', 'email', 'addresses'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) req.customer[key] = req.body[key];
  }
  await req.customer.save();
  return sendSuccess(res, { customer: req.customer }, 200, 'Profile updated.');
});
