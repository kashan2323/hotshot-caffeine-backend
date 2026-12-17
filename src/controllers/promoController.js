import Promo from '../models/Promo.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

/**
 * POST /api/promos/validate
 * Body: { code, subtotal }
 */
export const validatePromo = asyncHandler(async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Number(req.body.subtotal) || 0;

  if (!code) throw ApiError.badRequest('Promo code is required.');

  const promo = await Promo.findOne({ code, active: true });
  if (!promo) throw ApiError.badRequest('That promo code is not valid.');
  if (promo.expiresAt && promo.expiresAt < new Date()) {
    throw ApiError.badRequest('That promo code has expired.');
  }
  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    throw ApiError.badRequest(
      `Add Rs ${(promo.minSubtotal - subtotal).toLocaleString('en-US')} more to use ${promo.code}.`,
    );
  }

  let discount = 0;
  if (promo.type === 'percent') discount = Math.round((subtotal * promo.value) / 100);
  if (promo.type === 'flat') discount = Math.min(promo.value, subtotal);

  return sendSuccess(res, {
    promo,
    discount,
    freeShipping: promo.type === 'shipping',
  }, 200, `${promo.code} applied — ${promo.label}`);
});

/** GET /api/promos — public active promos, admin can see all */
export const listPromos = asyncHandler(async (req, res) => {
  const filter = {};
  if (!req.admin || req.query.all !== 'true') filter.active = true;
  const promos = await Promo.find(filter).sort({ createdAt: -1 }).lean();
  return sendSuccess(res, { promos });
});

/** POST /api/promos — admin */
export const createPromo = asyncHandler(async (req, res) => {
  const promo = await Promo.create({
    code: req.body.code,
    type: req.body.type,
    value: req.body.value,
    label: req.body.label,
    minSubtotal: req.body.minSubtotal,
    active: req.body.active,
    expiresAt: req.body.expiresAt || null,
  });
  return sendSuccess(res, { promo }, 201, 'Promo created.');
});

/** PUT /api/promos/:id — admin */
export const updatePromo = asyncHandler(async (req, res) => {
  const promo = await Promo.findById(req.params.id);
  if (!promo) throw ApiError.notFound('Promo not found.');

  const allowed = ['code', 'type', 'value', 'label', 'minSubtotal', 'active', 'expiresAt'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) promo[key] = req.body[key];
  }

  await promo.save();
  return sendSuccess(res, { promo }, 200, 'Promo updated.');
});

/** DELETE /api/promos/:id — admin */
export const deletePromo = asyncHandler(async (req, res) => {
  const promo = await Promo.findById(req.params.id);
  if (!promo) throw ApiError.notFound('Promo not found.');
  await promo.deleteOne();
  return sendSuccess(res, { id: promo._id }, 200, 'Promo deleted.');
});
