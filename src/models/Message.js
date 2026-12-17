import mongoose from 'mongoose';
import { generateId } from '../utils/helpers.js';

const messageSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      default: () => generateId('msg'),
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: '' },
    subject: { type: String, trim: true, default: 'General question' },
    message: { type: String, required: true, trim: true },
    source: { type: String, trim: true, default: 'contact-page' },
    status: {
      type: String,
      enum: ['new', 'read', 'replied', 'archived'],
      default: 'new',
      index: true,
    },
    reply: { type: String, trim: true, default: '' },
    repliedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);

messageSchema.index({ createdAt: -1 });

export default mongoose.model('Message', messageSchema);
