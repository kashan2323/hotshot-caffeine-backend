import mongoose from 'mongoose';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import {
  buildPagination,
  sendPaginated,
  sendSuccess,
} from '../utils/response.js';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1 },
  name: { name: 1 },
  order: { order: 1, createdAt: 1 },
};

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function findProduct(identifier) {
  const query = [{ id: identifier }];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier });
  const product = await Product.findOne({ $or: query });
  if (!product) throw ApiError.notFound('Product not found.');
  return product;
}

/** GET /api/products */
export const listProducts = asyncHandler(async (req, res) => {
  const {
    category,
    featured,
    available,
    q,
    sort = 'order',
    page = 1,
    limit = 100,
  } = req.query;

  const filter = {};
  if (category && category !== 'all') filter.category = String(category).toLowerCase();
  if (featured !== undefined) filter.featured = featured === 'true' || featured === true;
  if (available !== undefined) filter.available = available === 'true';
  if (q) {
    const regex = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: regex }, { desc: regex }, { badge: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(500, Math.max(1, Number(limit) || 100));

  const [products, total] = await Promise.all([
    Product.find(filter)
      .sort(SORTS[sort] || SORTS.order)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return sendPaginated(
    res,
    { products },
    buildPagination(total, pageNum, limitNum),
  );
});

/** GET /api/products/:id */
export const getProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.id);
  return sendSuccess(res, { product });
});

/** POST /api/products (admin) */
export const createProduct = asyncHandler(async (req, res) => {
  const categoryId = String(req.body.category || '').toLowerCase();
  const category = await Category.findOne({ id: categoryId });
  if (!category) throw ApiError.badRequest(`Unknown category: ${categoryId}`);

  const payload = {
    name: req.body.name,
    category: categoryId,
    price: req.body.price,
    desc: req.body.desc,
    image: req.body.image,
    rating: req.body.rating,
    reviews: req.body.reviews,
    kcal: req.body.kcal,
    badge: req.body.badge,
    featured: req.body.featured,
    available: req.body.available,
    order: req.body.order,
  };

  if (req.body.id) {
    const exists = await Product.findOne({ id: req.body.id });
    if (exists) throw ApiError.conflict(`Product id "${req.body.id}" already exists.`);
    payload.id = req.body.id;
  }

  Object.keys(payload).forEach((key) => payload[key] === undefined && delete payload[key]);

  const product = await Product.create(payload);
  return sendSuccess(res, { product }, 201, 'Product created.');
});

/** PUT /api/products/:id (admin) — full update */
export const updateProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.id);

  const allowed = [
    'name',
    'category',
    'price',
    'desc',
    'image',
    'rating',
    'reviews',
    'kcal',
    'badge',
    'featured',
    'available',
    'order',
  ];

  for (const key of allowed) {
    if (req.body[key] !== undefined) product[key] = req.body[key];
  }

  if (req.body.category && req.body.category !== product.category) {
    const category = await Category.findOne({ id: String(req.body.category).toLowerCase() });
    if (!category) throw ApiError.badRequest(`Unknown category: ${req.body.category}`);
  }

  await product.save();
  return sendSuccess(res, { product }, 200, 'Product updated.');
});

/** PATCH /api/products/:id (admin) — partial update */
export const patchProduct = updateProduct;

/** DELETE /api/products/:id (admin) */
export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await findProduct(req.params.id);
  await product.deleteOne();
  return sendSuccess(res, { id: product.id }, 200, 'Product deleted.');
});

/** GET /api/products/meta/summary (admin) */
export const productSummary = asyncHandler(async (_req, res) => {
  const [total, featured, outOfStock, byCategory] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ featured: true }),
    Product.countDocuments({ available: false }),
    Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return sendSuccess(res, {
    total,
    featured,
    outOfStock,
    byCategory: byCategory.map((item) => ({ category: item._id, count: item.count })),
  });
});
