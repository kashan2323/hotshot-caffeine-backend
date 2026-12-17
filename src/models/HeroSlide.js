import mongoose from 'mongoose';

const heroSlideSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true },
    kicker: { type: String, trim: true, default: '' },
    title: { type: String, trim: true, default: '' },
    accent: { type: String, trim: true, default: '' },
    text: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '' },
    tag: { type: String, trim: true, default: '' },
    name: { type: String, trim: true, default: '' },
    price: { type: String, trim: true, default: '' },
    cta: { type: String, trim: true, default: '/menu' },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model('HeroSlide', heroSlideSchema);
