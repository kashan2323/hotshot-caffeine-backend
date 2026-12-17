import mongoose from 'mongoose';

const promoSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      enum: ['percent', 'flat', 'shipping'],
      required: true,
    },
    value: { type: Number, min: 0, default: 0 },
    label: { type: String, trim: true, default: '' },
    minSubtotal: { type: Number, min: 0, default: 0 },
    active: { type: Boolean, default: true },
    usageCount: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('Promo', promoSchema);
