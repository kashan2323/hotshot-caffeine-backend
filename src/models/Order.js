import mongoose from 'mongoose';
import { generateId } from '../utils/helpers.js';

const orderItemSchema = new mongoose.Schema(
  {
    key: { type: String, default: '' },
    id: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, default: '' },
    image: { type: String, default: '' },
    size: { type: String, default: 'Regular' },
    price: { type: Number, required: true, min: 0 },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderCustomerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, required: true, trim: true },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: 'Lahore' },
    notes: { type: String, trim: true, default: '' },
    deliveryType: {
      type: String,
      enum: ['delivery', 'pickup'],
      default: 'delivery',
    },
    payment: { type: String, trim: true, default: 'Cash on delivery' },
  },
  { _id: false },
);

const totalsSchema = new mongoose.Schema(
  {
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    tax: { type: Number, default: 0 },
    delivery: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    cartCount: { type: Number, default: 0 },
  },
  { _id: false },
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'delivered', 'cancelled'],
      required: true,
    },
    at: { type: Date, default: Date.now },
    note: { type: String, default: '' },
  },
  { _id: false },
);

const whatsappAlertSchema = new mongoose.Schema(
  {
    ok: { type: Boolean, default: false },
    provider: { type: String, default: '' },
    error: { type: String, default: '' },
    sentAt: { type: Date, default: null },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: () => {
        const seq = generateId('tmp');
        return `HSC-${seq.slice(-6).toUpperCase()}`;
      },
    },
    customer: { type: orderCustomerSchema, required: true },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: 'An order must contain at least one item.',
      },
    },
    totals: { type: totalsSchema, default: () => ({}) },
    promo: { type: String, trim: true, uppercase: true, default: null },
    status: {
      type: String,
      enum: ['pending', 'preparing', 'ready', 'delivered', 'cancelled'],
      default: 'pending',
      index: true,
    },
    statusHistory: { type: [statusHistorySchema], default: [] },
    source: { type: String, trim: true, default: 'website' },
    adminNote: { type: String, trim: true, default: '' },
    whatsappAlert: { type: whatsappAlertSchema, default: () => ({}) },
  },
  { timestamps: true, versionKey: false },
);

orderSchema.index({ createdAt: -1 });
orderSchema.index({ 'customer.phone': 1 });
orderSchema.index({ id: 'text', 'customer.name': 'text', 'customer.phone': 'text' });

orderSchema.pre('save', function ensureHistory() {
  if (this.isNew && this.statusHistory.length === 0) {
    this.statusHistory.push({ status: this.status, at: new Date() });
  }
});

export default mongoose.model('Order', orderSchema);
