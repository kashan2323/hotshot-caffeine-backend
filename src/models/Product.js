import mongoose from 'mongoose';
import { generateId } from '../utils/helpers.js';

const productSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      default: () => generateId('p'),
    },
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    price: { type: Number, required: true, min: 0, default: 0 },
    desc: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '/fallback.svg' },
    rating: { type: Number, min: 0, max: 5, default: 5 },
    reviews: { type: Number, min: 0, default: 0 },
    kcal: { type: Number, min: 0, default: 0 },
    badge: { type: String, trim: true, default: '' },
    featured: { type: Boolean, default: false, index: true },
    available: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true, versionKey: false },
);

productSchema.index({ name: 'text', desc: 'text', badge: 'text' });
productSchema.index({ category: 1, featured: 1 });

export default mongoose.model('Product', productSchema);
