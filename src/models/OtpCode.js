import crypto from 'crypto';
import mongoose from 'mongoose';

const otpCodeSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, trim: true, index: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    consumedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

// Auto-clean expired OTPs
otpCodeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

otpCodeSchema.statics.hashCode = function hashCode(phone, code) {
  const secret = process.env.JWT_SECRET || 'hotshot_caffeine_dev_secret';
  return crypto.createHmac('sha256', secret).update(`${phone}:${code}`).digest('hex');
};

otpCodeSchema.statics.generateCode = function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
};

export default mongoose.model('OtpCode', otpCodeSchema);
