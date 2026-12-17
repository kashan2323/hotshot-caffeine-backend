import mongoose from 'mongoose';
import { generateId } from '../utils/helpers.js';

const snapshotSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    total: { type: Number, default: 0 },
    status: { type: String, default: 'pending' },
    customer: { type: String, default: '' },
    itemsCount: { type: Number, default: 0 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const topProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    qty: { type: Number, default: 0 },
    revenue: { type: Number, default: 0 },
  },
  { _id: false },
);

const reportSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => generateId('rep'),
    },
    date: { type: String, required: true, unique: true, trim: true },
    note: { type: String, trim: true, default: '' },
    sales: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    delivery: { type: Number, default: 0 },
    totalOrders: { type: Number, default: 0 },
    deliveredCount: { type: Number, default: 0 },
    cancelledCount: { type: Number, default: 0 },
    itemsSold: { type: Number, default: 0 },
    avgOrder: { type: Number, default: 0 },
    byCategory: { type: mongoose.Schema.Types.Mixed, default: {} },
    topProducts: { type: [topProductSchema], default: [] },
    ordersSnapshot: { type: [snapshotSchema], default: [] },
    savedBy: { type: String, default: 'admin' },
  },
  { timestamps: true, versionKey: false },
);

reportSchema.index({ date: -1 });

export default mongoose.model('Report', reportSchema);
