import Setting from '../models/Setting.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import {
  sendTestWhatsApp,
  whatsappConfigStatus,
} from '../services/whatsappService.js';

/** GET /api/settings — public store configuration */
export const getSettings = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  return sendSuccess(res, { settings });
});

/** PUT /api/settings — admin */
export const updateSettings = asyncHandler(async (req, res) => {
  const settings = await Setting.getSingleton();

  const allowed = [
    'storeName',
    'storeOpen',
    'deliveryFee',
    'freeDeliveryAt',
    'taxRate',
    'currency',
    'phone',
    'whatsappName',
    'whatsappNumber',
    'address',
    'email',
    'openingHours',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) settings[key] = req.body[key];
  }

  await settings.save();
  return sendSuccess(res, { settings }, 200, 'Settings updated.');
});

/** PUT /api/settings/pin — admin */
export const updateAdminPin = asyncHandler(async (req, res) => {
  const { currentPin, newPin } = req.body;

  if (!newPin || String(newPin).length < 4) {
    throw ApiError.badRequest('New PIN must be at least 4 characters.');
  }

  const settings = await Setting.findOne({ key: 'store' }).select('+adminPinHash');
  const store = settings || (await Setting.getSingleton());

  if (currentPin !== undefined) {
    const valid = await store.verifyPin(currentPin);
    if (!valid) throw ApiError.unauthorized('Current PIN is incorrect.');
  }

  await store.setPin(String(newPin));
  await store.save();

  return sendSuccess(res, { updated: true }, 200, 'Admin PIN updated successfully.');
});

/** POST /api/settings/whatsapp/test — admin */
export const testWhatsApp = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  const result = await sendTestWhatsApp(settings);
  const status = whatsappConfigStatus(settings);

  const message = result.ok
    ? `Test message sent to ${status.recipient}.`
    : result.error || 'Could not send the WhatsApp test message.';

  return sendSuccess(res, { result, whatsapp: status }, result.ok ? 200 : 202, message);
});

/** POST /api/settings/store/open — admin */
export const openStore = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  settings.storeOpen = true;
  await settings.save();
  return sendSuccess(res, { settings }, 200, 'Store is now open.');
});

/** POST /api/settings/store/close — admin */
export const closeStore = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  settings.storeOpen = false;
  settings.lastClosedAt = new Date();
  await settings.save();
  return sendSuccess(res, { settings }, 200, 'Store is now closed.');
});
