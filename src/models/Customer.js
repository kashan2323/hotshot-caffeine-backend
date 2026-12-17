import mongoose from 'mongoose';

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, default: 'Home' },
    address: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: 'Lahore' },
    area: { type: String, trim: true, default: '' },
    isDefault: { type: Boolean, default: false },
  },
  { _id: false },
);

const customerSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    addresses: { type: [addressSchema], default: [] },
    totalOrders: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },
    lastLoginAt: { type: Date, default: Date.now },
    lastOrderAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('Customer', customerSchema);
