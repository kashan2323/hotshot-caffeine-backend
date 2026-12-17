import mongoose from 'mongoose';
import { buildInitials, generateId } from '../utils/helpers.js';

const reviewSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => generateId('rev'),
    },
    name: { type: String, required: true, trim: true },
    role: { type: String, trim: true, default: 'Customer' },
    text: { type: String, required: true, trim: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    initials: { type: String, trim: true, uppercase: true, default: '' },
    productId: { type: String, trim: true, default: '' },
    approved: { type: Boolean, default: true, index: true },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true, versionKey: false },
);

reviewSchema.pre('validate', function setInitials() {
  if (!this.initials && this.name) this.initials = buildInitials(this.name);
});

export default mongoose.model('Review', reviewSchema);
