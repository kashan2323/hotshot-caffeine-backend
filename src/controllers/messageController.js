import mongoose from 'mongoose';
import Message from '../models/Message.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from '../utils/response.js';

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findMessage(identifier) {
  const query = [{ id: identifier }];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier });
  const message = await Message.findOne({ $or: query });
  if (!message) throw ApiError.notFound('Message not found.');
  return message;
}

/** POST /api/messages — public contact form */
export const createMessage = asyncHandler(async (req, res) => {
  const message = await Message.create({
    name: req.body.name,
    email: req.body.email,
    phone: req.body.phone,
    subject: req.body.subject || 'General question',
    message: req.body.message,
    source: req.body.source || 'contact-page',
    status: 'new',
  });

  return sendSuccess(res, { message }, 201, 'Message sent — we will reply soon.');
});

/** GET /api/messages — admin */
export const listMessages = asyncHandler(async (req, res) => {
  const { status, q, page = 1, limit = 100 } = req.query;
  const filter = {};

  if (status && status !== 'all') filter.status = status;
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [
      { name: regex },
      { email: regex },
      { phone: regex },
      { subject: regex },
      { message: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));

  const [messages, total] = await Promise.all([
    Message.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Message.countDocuments(filter),
  ]);

  const counts = await Message.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  return sendPaginated(res, {
    messages,
    counts: Object.fromEntries(counts.map((item) => [item._id, item.count])),
  }, buildPagination(total, pageNum, limitNum));
});

/** GET /api/messages/:id — admin */
export const getMessage = asyncHandler(async (req, res) => {
  const message = await findMessage(req.params.id);
  return sendSuccess(res, { message });
});

/** PATCH /api/messages/:id/status — admin */
export const updateMessageStatus = asyncHandler(async (req, res) => {
  const { status, reply } = req.body;
  const allowed = ['new', 'read', 'replied', 'archived'];
  if (!allowed.includes(status)) {
    throw ApiError.badRequest(`Status must be one of: ${allowed.join(', ')}`);
  }

  const message = await findMessage(req.params.id);
  message.status = status;
  if (reply !== undefined) message.reply = reply;
  if (status === 'replied') message.repliedAt = new Date();
  await message.save();

  return sendSuccess(res, { message }, 200, 'Message status updated.');
});

/** DELETE /api/messages/:id — admin */
export const deleteMessage = asyncHandler(async (req, res) => {
  const message = await findMessage(req.params.id);
  await message.deleteOne();
  return sendSuccess(res, { id: message.id }, 200, 'Message deleted.');
});
