import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Message from '../models/Message.js';
import Review from '../models/Review.js';
import Customer from '../models/Customer.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { getDailyStats } from '../services/statsService.js';
import { roundCurrency } from '../utils/helpers.js';

/** GET /api/dashboard/stats — admin */
export const getDashboard = asyncHandler(async (_req, res) => {
  const today = await getDailyStats();

  const [
    products,
    totalOrders,
    pendingOrders,
    messages,
    newMessages,
    reviews,
    visibleReviews,
    customers,
    allTimeAgg,
  ] = await Promise.all([
    Product.countDocuments(),
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Message.countDocuments(),
    Message.countDocuments({ status: 'new' }),
    Review.countDocuments(),
    Review.countDocuments({ approved: true }),
    Customer.countDocuments(),
    Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $group: { _id: null, sales: { $sum: '$totals.total' }, orders: { $sum: 1 } } },
    ]),
  ]);

  return sendSuccess(res, {
    today: {
      date: today.date,
      sales: today.sales,
      totalOrders: today.totalOrders,
      deliveredCount: today.deliveredCount,
      cancelledCount: today.cancelledCount,
      itemsSold: today.itemsSold,
      avgOrder: today.avgOrder,
      byCategory: today.byCategory,
      topProducts: today.topProducts,
    },
    allTime: {
      sales: roundCurrency(allTimeAgg[0]?.sales || 0),
      orders: allTimeAgg[0]?.orders || 0,
    },
    counts: {
      products,
      totalOrders,
      pendingOrders,
      messages,
      newMessages,
      reviews,
      visibleReviews,
      customers,
    },
  });
});

/** GET /api/dashboard/recent-orders — admin */
export const getRecentOrders = asyncHandler(async (req, res) => {
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 6));
  const orders = await Order.find().sort({ createdAt: -1 }).limit(limit).lean();
  return sendSuccess(res, { orders });
});

/** GET /api/dashboard/top-products — admin */
export const getTopProducts = asyncHandler(async (req, res) => {
  const date = req.query.date;
  const stats = await getDailyStats(date);
  return sendSuccess(res, { date: stats.date, topProducts: stats.topProducts });
});
