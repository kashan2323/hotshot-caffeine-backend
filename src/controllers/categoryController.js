import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';

async function findCategory(identifier) {
  const query = [{ id: identifier }];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier });
  const category = await Category.findOne({ $or: query });
  if (!category) throw ApiError.notFound('Category not found.');
  return category;
}

/** GET /api/categories */
export const listCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.active !== undefined) filter.active = req.query.active === 'true';
  if (!req.admin && req.query.includeInactive !== 'true') filter.active = true;

  const categories = await Category.find(filter).sort({ order: 1, name: 1 }).lean();

  if (req.query.withCounts === 'true') {
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = Object.fromEntries(counts.map((c) => [c._id, c.count]));
    categories.forEach((cat) => {
      cat.productCount = countMap[cat.id] || 0;
    });
  }

  return sendSuccess(res, { categories });
});

/** GET /api/categories/:id */
export const getCategory = asyncHandler(async (req, res) => {
  const category = await findCategory(req.params.id);
  const productCount = await Product.countDocuments({ category: category.id });
  return sendSuccess(res, { category: { ...category.toObject(), productCount } });
});

/** POST /api/categories (admin) */
export const createCategory = asyncHandler(async (req, res) => {
  const id = String(req.body.id || req.body.name || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  if (!id) throw ApiError.badRequest('Category id or name is required.');

  const exists = await Category.findOne({ id });
  if (exists) throw ApiError.conflict(`Category "${id}" already exists.`);

  const category = await Category.create({
    id,
    name: req.body.name || id,
    short: req.body.short,
    tagline: req.body.tagline,
    image: req.body.image,
    order: req.body.order,
    active: req.body.active,
  });

  return sendSuccess(res, { category }, 201, 'Category created.');
});

/** PUT /api/categories/:id (admin) */
export const updateCategory = asyncHandler(async (req, res) => {
  const category = await findCategory(req.params.id);

  const allowed = ['name', 'short', 'tagline', 'image', 'order', 'active'];
  for (const key of allowed) {
    if (req.body[key] !== undefined) category[key] = req.body[key];
  }

  await category.save();
  return sendSuccess(res, { category }, 200, 'Category updated.');
});

/** DELETE /api/categories/:id (admin) */
export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await findCategory(req.params.id);
  const products = await Product.countDocuments({ category: category.id });

  if (products > 0) {
    throw ApiError.badRequest(
      `Cannot delete "${category.id}" while ${products} product(s) use it. Move or delete those products first.`,
    );
  }

  await category.deleteOne();
  return sendSuccess(res, { id: category.id }, 200, 'Category deleted.');
});
