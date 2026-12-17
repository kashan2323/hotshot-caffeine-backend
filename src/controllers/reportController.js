import mongoose from 'mongoose';
import Report from '../models/Report.js';
import Setting from '../models/Setting.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/response.js';
import { getDailyStats } from '../services/statsService.js';
import { isDateKey, todayKey } from '../utils/helpers.js';

async function findReport(identifier) {
  const query = [{ id: identifier }, { date: identifier }];
  if (mongoose.isValidObjectId(identifier)) query.push({ _id: identifier });
  const report = await Report.findOne({ $or: query });
  if (!report) throw ApiError.notFound('Report not found.');
  return report;
}

/** GET /api/reports/daily?date=YYYY-MM-DD — admin live stats */
export const getDailyReport = asyncHandler(async (req, res) => {
  const date = req.query.date || todayKey();
  if (!isDateKey(date)) throw ApiError.badRequest('Invalid date. Use YYYY-MM-DD.');

  const stats = await getDailyStats(date);
  return sendSuccess(res, { report: stats });
});

/** GET /api/reports — admin */
export const listReports = asyncHandler(async (_req, res) => {
  const reports = await Report.find().sort({ date: -1 }).lean();
  return sendSuccess(res, { reports, count: reports.length });
});

/** GET /api/reports/:id — admin */
export const getReport = asyncHandler(async (req, res) => {
  const report = await findReport(req.params.id);
  return sendSuccess(res, { report });
});

/**
 * POST /api/reports/close-store — admin
 * Body: { date?, note? }
 * Saves/updates the day's report and closes the store — same flow as
 * closeStoreAndSaveReport() in the current frontend.
 */
export const closeStoreAndSaveReport = asyncHandler(async (req, res) => {
  const date = req.body.date || todayKey();
  if (!isDateKey(date)) throw ApiError.badRequest('Invalid date. Use YYYY-MM-DD.');

  const stats = await getDailyStats(date);

  const ordersSnapshot = stats.orders.map((order) => ({
    id: order.id,
    total: order.totals?.total || 0,
    status: order.status,
    customer: order.customer?.name || '',
    itemsCount: (order.items || []).reduce((n, item) => n + (Number(item.qty) || 0), 0),
    createdAt: order.createdAt,
  }));

  const payload = {
    date,
    note: req.body.note || '',
    sales: stats.sales,
    subtotal: stats.subtotal,
    discount: stats.discount,
    tax: stats.tax,
    delivery: stats.delivery,
    totalOrders: stats.totalOrders,
    deliveredCount: stats.deliveredCount,
    cancelledCount: stats.cancelledCount,
    itemsSold: stats.itemsSold,
    avgOrder: stats.avgOrder,
    byCategory: stats.byCategory,
    topProducts: stats.topProducts,
    ordersSnapshot,
    savedBy: 'admin',
  };

  const report = await Report.findOneAndUpdate(
    { date },
    { $set: payload },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );

  const settings = await Setting.getSingleton();
  settings.storeOpen = false;
  settings.lastClosedAt = new Date();
  await settings.save();

  return sendSuccess(
    res,
    { report, settings },
    200,
    `Daily report saved for ${date}. Store closed.`,
  );
});

/** POST /api/reports/open-store — admin */
export const reopenStore = asyncHandler(async (_req, res) => {
  const settings = await Setting.getSingleton();
  settings.storeOpen = true;
  await settings.save();
  return sendSuccess(res, { settings }, 200, 'Store reopened.');
});

/** DELETE /api/reports/:id — admin */
export const deleteReport = asyncHandler(async (req, res) => {
  const report = await findReport(req.params.id);
  await report.deleteOne();
  return sendSuccess(res, { id: report.id, date: report.date }, 200, 'Report deleted.');
});

/** GET /api/reports/dates — admin list of dates that have orders/reports */
export const listReportDates = asyncHandler(async (_req, res) => {
  const reports = await Report.find().select('date').lean();
  return sendSuccess(res, {
    dates: reports.map((report) => report.date).sort().reverse(),
  });
});
