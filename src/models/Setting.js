import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import env from '../config/env.js';

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'store', unique: true, immutable: true },
    storeName: { type: String, default: 'HotShot Caffeine', trim: true },
    storeOpen: { type: Boolean, default: true },
    deliveryFee: { type: Number, default: 149 },
    freeDeliveryAt: { type: Number, default: 2500 },
    taxRate: { type: Number, default: 5, min: 0, max: 100 },
    currency: { type: String, default: 'Rs' },
    phone: { type: String, default: '+92 370 0257544' },
    // Owner contact shown to customers after checkout. Orders are also sent to
    // this WhatsApp number so the shop can manage new orders from the phone.
    whatsappName: { type: String, default: 'HotShot Caffeine', trim: true },
    whatsappNumber: { type: String, default: '+92 370 0257544', trim: true },
    address: {
      type: String,
      default: '24-C, MM Alam Road, Gulberg III, Lahore',
    },
    email: { type: String, default: 'hello@hotshotcaffeine.com' },
    openingHours: { type: String, default: 'Mon – Sun · 8:00 AM – 2:00 AM' },
    adminPinHash: { type: String, select: false },
    lastClosedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

settingsSchema.methods.setPin = async function setPin(pin) {
  this.adminPinHash = await bcrypt.hash(String(pin), 10);
};

settingsSchema.methods.verifyPin = async function verifyPin(pin) {
  if (!this.adminPinHash) return String(pin) === env.adminPin;
  return bcrypt.compare(String(pin), this.adminPinHash);
};

settingsSchema.statics.getSingleton = async function getSingleton() {
  let settings = await this.findOne({ key: 'store' });
  if (settings) return settings;

  settings = new this({ key: 'store' });
  await settings.setPin(env.adminPin);
  await settings.save();
  return settings;
};

settingsSchema.set('toJSON', {
  virtuals: true,
  transform: (_doc, ret) => {
    delete ret.adminPinHash;
    delete ret.__v;
    return ret;
  },
});

export default mongoose.model('Setting', settingsSchema);
