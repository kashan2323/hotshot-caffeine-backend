import mongoose from 'mongoose';
import Order from '../models/Order.js';
import Promo from '../models/Promo.js';
import Setting from '../models/Setting.js';
import Customer from '../models/Customer.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from '../utils/response.js';
import {
  dayRange,
  generateOrderId,
  isDateKey,
  normalizePhone,
  phoneMatchRegex,
  roundCurrency,
  samePhone,
  todayKey,
} from '../utils/helpers.js';
import { sendOwnerOrderAlert } from '../services/whatsappService.js';

const STATUSES = ['pending', 'preparing', 'ready', 'delivered', 'cancelled'];
const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  total_desc: { 'totals.total': -1 },
  total_asc: { 'totals.total': 1 },
};

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeItems(rawItems = []) {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw ApiError.badRequest('Order must contain at least one item.');
  }

  return rawItems.map((item) => {
    const price = Number(item.price);
    const qty = Number(item.qty);
    if (!item.id || !item.name) throw ApiError.badRequest('Each item needs an id and name.');
    if (!Number.isFinite(price) || price < 0) throw ApiError.badRequest('Item price is invalid.');
    if (!Number.isInteger(qty) || qty < 1) throw ApiError.badRequest('Item quantity must be a positive whole number.');

    return {
      key: item.key || `${item.id}-${item.size || 'Regular'}`,
      id: String(item.id),
      name: String(item.name),
      category: item.category || '',
      image: item.image || '',
      size: item.size || 'Regular',
      price: roundCurrency(price),
      qty,
    };
  });
}

async function resolvePromo(code, subtotal) {
  if (!code) return null;
  const promo = await Promo.findOne({
    code: String(code).trim().toUpperCase(),
    active: true,
  });

  if (!promo) throw ApiError.badRequest('That promo code is not valid.');
  if (promo.expiresAt && promo.expiresAt < new Date()) {
    throw ApiError.badRequest('That promo code has expired.');
  }
  if (promo.minSubtotal && subtotal < promo.minSubtotal) {
    throw ApiError.badRequest(
      `Add Rs ${(promo.minSubtotal - subtotal).toLocaleString('en-US')} more to use ${promo.code}.`,
    );
  }
  return promo;
}

function calculateTotals(items, promo, settings, deliveryType) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  let discount = 0;
  if (promo) {
    if (promo.type === 'percent') {
      discount = Math.round((subtotal * promo.value) / 100);
    } else if (promo.type === 'flat') {
      discount = Math.min(promo.value, subtotal);
    }
  }

  const taxable = Math.max(subtotal - discount, 0);
  const taxRate = Number(settings.taxRate) || 0;
  const tax = Math.round(taxable * (taxRate / 100));

  const isPickup = deliveryType === 'pickup';
  const freeDelivery =
    promo?.type === 'shipping' ||
    subtotal >= Number(settings.freeDeliveryAt || 0);

  const delivery = isPickup || freeDelivery ? 0 : Number(settings.deliveryFee) || 0;
  const total = taxable + tax + delivery;
  const cartCount = items.reduce((sum, item) => sum + item.qty, 0);

  return {
    subtotal: roundCurrency(subtotal),
    discount: roundCurrency(discount),
    tax: roundCurrency(tax),
    delivery: roundCurrency(delivery),
    total: roundCurrency(total),
    cartCount,
  };
}

async function createUniqueOrderId() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const id = generateOrderId();
    // eslint-disable-next-line no-await-in-loop
    if (!(await Order.exists({ id }))) return id;
  }
  return `HSC-${Date.now().toString().slice(-6)}`;
}

/** POST /api/orders — public checkout */
export const createOrder = asyncHandler(async (req, res) => {
  const items = normalizeItems(req.body.items);
  const settings = await Setting.getSingleton();

  const customer = req.body.customer || {};
  // When the customer is logged in, their login number is authoritative so the
  // shop always gets the correct contact number on WhatsApp.
  const loginPhone = normalizePhone(req.customer?.phone || '');
  const customerPhone = loginPhone || normalizePhone(customer.phone);

  if (!customer.name || !customerPhone) {
    throw ApiError.badRequest('Customer name and phone are required.');
  }

  const promoCode = req.body.promo || req.body.promoCode || null;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const promo = await resolvePromo(promoCode, subtotal);

  const deliveryType = customer.deliveryType === 'pickup' ? 'pickup' : 'delivery';
  const totals = calculateTotals(items, promo, settings, deliveryType);

  const order = await Order.create({
    id: await createUniqueOrderId(),
    customer: {
      name: String(customer.name).trim(),
      email: customer.email ? String(customer.email).trim().toLowerCase() : '',
      phone: customerPhone,
      address: customer.address || '',
      city: customer.city || 'Lahore',
      notes: customer.notes || '',
      deliveryType,
      // Only cash on delivery is supported on this store.
      payment: 'Cash on delivery',
    },
    items,
    totals,
    promo: promo?.code || null,
    status: 'pending',
    statusHistory: [{ status: 'pending', at: new Date() }],
    source: req.body.source || 'website',
  });

  // Keep a lightweight customer record for repeat ordering + reports.
  const customerRegex = phoneMatchRegex(order.customer.phone);
  const existingCustomer = customerRegex
    ? await Customer.findOne({ phone: customerRegex })
    : null;
  if (existingCustomer) {
    existingCustomer.phone = order.customer.phone;
    existingCustomer.name = existingCustomer.name || order.customer.name;
    existingCustomer.email = existingCustomer.email || order.customer.email;
    existingCustomer.totalOrders += 1;
    existingCustomer.totalSpent += totals.total;
    existingCustomer.lastOrderAt = new Date();
    await existingCustomer.save();
  } else {
    await Customer.create({
      phone: order.customer.phone,
      name: order.customer.name,
      email: order.customer.email,
      totalOrders: 1,
      totalSpent: totals.total,
      lastOrderAt: new Date(),
    });
  }

  if (promo) {
    await Promo.updateOne({ _id: promo._id }, { $inc: { usageCount: 1 } });
  }

  // Send the full order details to the owner's WhatsApp. Failures never block
  // the customer's order — the result is stored so the admin can see it.
  const alert = await sendOwnerOrderAlert(order, settings);
  order.whatsappAlert = alert;
  await order.save();

  return sendSuccess(res, { order }, 201, 'Order placed successfully.');
});

/** POST /api/orders/:id/whatsapp — admin (re-send alert to owner) */
export const resendOrderWhatsApp = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ id: req.params.id });
  if (!order) throw ApiError.notFound('Order not found.');

  const settings = await Setting.getSingleton();
  const alert = await sendOwnerOrderAlert(order, settings);
  order.whatsappAlert = alert;
  await order.save();

  return sendSuccess(
    res,
    { order },
    alert.ok ? 200 : 202,
    alert.ok
      ? 'Order details sent to WhatsApp.'
      : `Could not send WhatsApp message: ${alert.error}`,
  );
});

/** GET /api/orders — admin */
export const listOrders = asyncHandler(async (req, res) => {
  const { status, q, date, from, to, sort = 'newest', page = 1, limit = 100 } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;

  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { id: regex },
      { 'customer.name': regex },
      { 'customer.phone': regex },
      { 'customer.email': regex },
    ];
  }

  if (date) {
    if (!isDateKey(date)) throw ApiError.badRequest('Invalid date. Use YYYY-MM-DD.');
    const { start, end } = dayRange(date);
    filter.createdAt = { $gte: start, $lt: end };
  } else if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(`${from}T00:00:00`);
    if (to) filter.createdAt.$lt = new Date(`${to}T23:59:59.999`);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort(SORTS[sort] || SORTS.newest)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  const counts = await Order.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  return sendPaginated(res, {
    orders,
    counts: Object.fromEntries(counts.map((c) => [c._id, c.count])),
  }, buildPagination(total, pageNum, limitNum));
});

/** GET /api/orders/my — customer (token or ?phone=) */
export const getMyOrders = asyncHandler(async (req, res) => {
  const tokenPhone = normalizePhone(req.customer?.phone || '');
  const queryPhone = normalizePhone(req.query.phone || '');
  const phone = tokenPhone || queryPhone;
  if (!phone) {
    throw ApiError.badRequest('Provide a customer token or a phone query parameter.');
  }

  // Match past orders even if they were saved with a different formatting
  // (0300..., +92 300..., spaces or dashes).
  const phones = [phone, tokenPhone, queryPhone].filter(Boolean);
  const regexes = phones.map((p) => phoneMatchRegex(p)).filter(Boolean);
  const query = regexes.length ? { 'customer.phone': { $in: regexes } } : { 'customer.phone': phone };

  let orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  // Fallback: exact normalized match if regex query somehow missed.
  if (!orders.length && phones.length) {
    orders = await Order.find({ 'customer.phone': { $in: phones } })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
  }

  return sendSuccess(res, { orders, count: orders.length });
});

/** GET /api/orders/:id */
export const getOrder = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = [{ id }];
  if (mongoose.isValidObjectId(id)) query.push({ _id: id });

  const order = await Order.findOne({ $or: query });
  if (!order) throw ApiError.notFound('Order not found.');

  if (!req.admin) {
    const phone = req.customer?.phone || req.query.phone || '';
    if (!phone) throw ApiError.unauthorized('Provide a phone number or sign in to view this order.');
    if (!samePhone(phone, order.customer.phone)) throw ApiError.forbidden('You cannot view this order.');
  }

  return sendSuccess(res, { order });
});

/** PATCH /api/orders/:id/status — admin */
export const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  if (!STATUSES.includes(status)) {
    throw ApiError.badRequest(`Status must be one of: ${STATUSES.join(', ')}`);
  }

  const order = await Order.findOne({ id: req.params.id });
  if (!order) throw ApiError.notFound('Order not found.');

  order.status = status;
  order.statusHistory.push({ status, at: new Date(), note });
  await order.save();

  return sendSuccess(res, { order }, 200, `Order marked as ${status}.`);
});

/** PATCH /api/orders/:id — admin (notes / customer correction) */
export const updateOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ id: req.params.id });
  if (!order) throw ApiError.notFound('Order not found.');

  if (req.body.adminNote !== undefined) order.adminNote = req.body.adminNote;
  if (req.body.customer && typeof req.body.customer === 'object') {
    const allowed = ['name', 'email', 'phone', 'address', 'city', 'notes', 'deliveryType', 'payment'];
    for (const key of allowed) {
      if (req.body.customer[key] !== undefined) {
        order.customer[key] =
          key === 'phone' ? normalizePhone(req.body.customer[key]) : req.body.customer[key];
      }
    }
  }

  await order.save();
  return sendSuccess(res, { order }, 200, 'Order updated.');
});

/** DELETE /api/orders/:id — admin */
export const deleteOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ id: req.params.id });
  if (!order) throw ApiError.notFound('Order not found.');

  await order.deleteOne();
  return sendSuccess(res, { id: order.id }, 200, 'Order deleted.');
});

/** DELETE /api/orders — admin (cancel/delete all cancelled older than date) */
export const deleteCancelledOrders = asyncHandler(async (req, res) => {
  const before = req.query.before || todayKey();
  if (!isDateKey(before)) throw ApiError.badRequest('Invalid before date. Use YYYY-MM-DD.');
  const { start } = dayRange(before);

  const result = await Order.deleteMany({
    status: 'cancelled',
    createdAt: { $lt: start },
  });

  return sendSuccess(res, { deleted: result.deletedCount }, 200, 'Cancelled orders cleaned up.');
});

export { STATUSES };
