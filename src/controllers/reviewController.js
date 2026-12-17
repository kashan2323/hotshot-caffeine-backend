import mongoose from 'mongoose';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { buildInitials } from '../utils/helpers.js';

async function findReview(identifier) {
  const query = [{ id: identifier }];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier });
  const review = await Review.findOne({ $or: query });
  if (!review) throw ApiError.notFound('Review not found.');
  return review;
}

/**
 * GET /api/reviews
 * Public gets approved reviews only. Admin can pass ?all=true.
 */
export const listReviews = asyncHandler(async (req, res) => {
  const filter = {};

  if (!req.admin || req.query.all !== 'true') filter.approved = true;
  if (req.query.productId) filter.productId = req.query.productId;
  if (req.query.approved !== undefined) filter.approved = req.query.approved === 'true';

  const reviews = await Review.find(filter).sort({ date: -1, createdAt: -1 }).lean();
  return sendSuccess(res, { reviews });
});

/** GET /api/reviews/:id */
export const getReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  if (!review.approved && !req.admin) throw ApiError.notFound('Review not found.');
  return sendSuccess(res, { review });
});

/** POST /api/reviews — public (auto-approved, matching the current website) */
export const createReview = asyncHandler(async (req, res) => {
  const rating = Math.max(1, Math.min(5, Number(req.body.rating) || 5));
  const name = String(req.body.name || '').trim();

  const review = await Review.create({
    name,
    role: req.body.role || 'Customer',
    text: req.body.text,
    rating,
    initials: req.body.initials || buildInitials(name),
    productId: req.body.productId || '',
    approved: req.body.approved !== undefined ? Boolean(req.body.approved) : true,
    date: new Date(),
  });

  return sendSuccess(res, { review }, 201, 'Thank you for your review!');
});

/** PUT /api/reviews/:id — admin */
export const updateReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);

  const allowed = ['name', 'role', 'text', 'rating', 'initials', 'productId', 'approved'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) review[key] = req.body[key];
  }

  if (req.body.rating !== undefined) {
    review.rating = Math.max(1, Math.min(5, Number(req.body.rating) || 5));
  }
  if (req.body.name && !req.body.initials) {
    review.initials = buildInitials(req.body.name);
  }

  await review.save();
  return sendSuccess(res, { review }, 200, 'Review updated.');
});

/** PATCH /api/reviews/:id/approval — admin */
export const toggleReviewApproval = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  review.approved = req.body.approved !== undefined ? Boolean(req.body.approved) : !review.approved;
  await review.save();
  return sendSuccess(
    res,
    { review },
    200,
    review.approved ? 'Review is now visible.' : 'Review hidden from website.',
  );
});

/** DELETE /api/reviews/:id — admin */
export const deleteReview = asyncHandler(async (req, res) => {
  const review = await findReview(req.params.id);
  await review.deleteOne();
  return sendSuccess(res, { id: review.id }, 200, 'Review deleted.');
});
