import Order from '../models/Order.js';
import { dayRange, isDateKey, roundCurrency, todayKey } from '../utils/helpers.js';
import ApiError from '../utils/ApiError.js';

/**
 * Calculates a complete statistics snapshot for one day.
 * Mirrors the frontend getDailyStats() implementation.
 */
export async function getDailyStats(dateKey = todayKey()) {
  if (!isDateKey(dateKey)) {
    throw ApiError.badRequest('Invalid date. Use YYYY-MM-DD.');
  }

  const { start, end } = dayRange(dateKey);
  const orders = await Order.find({ createdAt: { $gte: start, $lt: end } })
    .sort({ createdAt: -1 })
    .lean();

  const delivered = orders.filter((order) => order.status !== 'cancelled');
  const cancelled = orders.filter((order) => order.status === 'cancelled');

  const sumField = (list, path) =>
    list.reduce((sum, order) => sum + (Number(order.totals?.[path]) || 0), 0);

  const sales = sumField(delivered, 'total');
  const subtotal = sumField(delivered, 'subtotal');
  const discount = sumField(delivered, 'discount');
  const tax = sumField(delivered, 'tax');
  const delivery = sumField(delivered, 'delivery');

  const itemsSold = delivered.reduce(
    (sum, order) =>
      sum +
      (order.items || []).reduce((n, item) => n + (Number(item.qty) || 0), 0),
    0,
  );

  const byCategory = {};
  const byProduct = {};

  for (const order of delivered) {
    for (const item of order.items || []) {
      const category = item.category || 'other';
      const lineRevenue = (Number(item.price) || 0) * (Number(item.qty) || 0);
      byCategory[category] = (byCategory[category] || 0) + lineRevenue;

      const productKey = item.name || item.id;
      if (!byProduct[productKey]) {
        byProduct[productKey] = { name: item.name, qty: 0, revenue: 0 };
      }
      byProduct[productKey].qty += Number(item.qty) || 0;
      byProduct[productKey].revenue += lineRevenue;
    }
  }

  const topProducts = Object.values(byProduct)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  return {
    date: dateKey,
    totalOrders: orders.length,
    deliveredCount: delivered.length,
    cancelledCount: cancelled.length,
    sales: roundCurrency(sales),
    subtotal: roundCurrency(subtotal),
    discount: roundCurrency(discount),
    tax: roundCurrency(tax),
    delivery: roundCurrency(delivery),
    itemsSold,
    avgOrder: delivered.length ? Math.round(sales / delivered.length) : 0,
    byCategory,
    topProducts,
    orders,
  };
}

export async function getDashboardStats() {
  const today = await getDailyStats();

  const [allTime] = await Order.aggregate([
    { $match: { status: { $ne: 'cancelled' } } },
    {
      $group: {
        _id: null,
        sales: { $sum: '$totals.total' },
        orders: { $sum: 1 },
      },
    },
  ]);

  const pendingOrders = await Order.countDocuments({ status: 'pending' });
  const totalOrders = await Order.countDocuments();

  return {
    today: {
      ...today,
      orders: undefined,
    },
    allTime: {
      sales: roundCurrency(allTime?.sales || 0),
      orders: allTime?.orders || 0,
    },
    counts: {
      totalOrders,
      pendingOrders,
    },
    recentOrders: await Order.find().sort({ createdAt: -1 }).limit(6).lean(),
  };
}
