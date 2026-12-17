/**
 * Seeds the HotShot Caffeine MongoDB database with the exact catalog the
 * frontend ships with, plus store settings, promos, reviews and hero slides.
 *
 * Usage:
 *   npm run seed          → upsert seed data
 *   npm run seed:fresh    → drop every collection first, then seed
 */
import mongoose from 'mongoose';
import env from '../config/env.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Review from '../models/Review.js';
import HeroSlide from '../models/HeroSlide.js';
import Promo from '../models/Promo.js';
import Setting from '../models/Setting.js';
import Order from '../models/Order.js';
import Message from '../models/Message.js';
import Report from '../models/Report.js';
import Customer from '../models/Customer.js';

import {
  categories,
  products,
  reviews,
  heroSlides,
} from '../data/catalog.js';

const fresh = process.argv.includes('--fresh');

const defaultPromos = [
  {
    code: 'HOTSHOT10',
    type: 'percent',
    value: 10,
    label: '10% off your order',
    minSubtotal: 0,
    active: true,
  },
  {
    code: 'GOLD500',
    type: 'flat',
    value: 500,
    label: 'Rs 500 off orders above Rs 3,000',
    minSubtotal: 3000,
    active: true,
  },
  {
    code: 'FREESHIP',
    type: 'shipping',
    value: 0,
    label: 'Free delivery',
    minSubtotal: 0,
    active: true,
  },
];

async function dropEverything() {
  console.log('🧨 Dropping existing collections (fresh seed)...');
  await Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    Review.deleteMany({}),
    HeroSlide.deleteMany({}),
    Promo.deleteMany({}),
    Setting.deleteMany({}),
    Order.deleteMany({}),
    Message.deleteMany({}),
    Report.deleteMany({}),
    Customer.deleteMany({}),
  ]);
}

async function seedCategories() {
  const ops = categories.map((category, index) => ({
    updateOne: {
      filter: { id: category.id },
      update: {
        $set: {
          id: category.id,
          name: category.name,
          short: category.short || '',
          tagline: category.tagline || '',
          image: category.image || '',
          order: index,
          active: true,
        },
      },
      upsert: true,
    },
  }));

  await Category.bulkWrite(ops);
  console.log(`✅ Categories seeded: ${categories.length}`);
}

async function seedProducts() {
  const ops = products.map((product, index) => ({
    updateOne: {
      filter: { id: product.id },
      update: {
        $set: {
          id: product.id,
          name: product.name,
          category: product.category,
          price: product.price,
          desc: product.desc || '',
          image: product.image || '/fallback.svg',
          rating: product.rating ?? 5,
          reviews: product.reviews ?? 0,
          kcal: product.kcal ?? 0,
          badge: product.badge || '',
          featured: Boolean(product.featured),
          available: true,
          order: index,
        },
      },
      upsert: true,
    },
  }));

  await Product.bulkWrite(ops);
  console.log(`✅ Products seeded: ${products.length}`);
}

async function seedReviews() {
  const ops = reviews.map((review, index) => {
    const id = review.id || `rev-${index + 1}`;
    const initials =
      review.initials ||
      String(review.name || 'G')
        .split(' ')
        .map((word) => word[0])
        .slice(0, 2)
        .join('')
        .toUpperCase();

    return {
      updateOne: {
        filter: { id },
        update: {
          $set: {
            id,
            name: review.name,
            role: review.role || 'Customer',
            text: review.text,
            rating: Number(review.rating) || 5,
            initials,
            approved: review.approved !== false,
            date: new Date(),
          },
        },
        upsert: true,
      },
    };
  });

  await Review.bulkWrite(ops);
  console.log(`✅ Reviews seeded: ${reviews.length}`);
}

async function seedHeroSlides() {
  const ops = heroSlides.map((slide, index) => ({
    updateOne: {
      filter: { id: slide.id },
      update: {
        $set: {
          id: slide.id,
          kicker: slide.kicker || '',
          title: slide.title || '',
          accent: slide.accent || '',
          text: slide.text || '',
          image: slide.image || '',
          tag: slide.tag || '',
          name: slide.name || '',
          price: slide.price || '',
          cta: slide.cta || '/menu',
          order: index,
          active: true,
        },
      },
      upsert: true,
    },
  }));

  await HeroSlide.bulkWrite(ops);
  console.log(`✅ Hero slides seeded: ${heroSlides.length}`);
}

async function seedPromos() {
  const ops = defaultPromos.map((promo) => ({
    updateOne: {
      filter: { code: promo.code },
      update: {
        $set: {
          type: promo.type,
          value: promo.value,
          label: promo.label,
          minSubtotal: promo.minSubtotal,
          active: promo.active,
        },
        $setOnInsert: { usageCount: 0 },
      },
      upsert: true,
    },
  }));

  await Promo.bulkWrite(ops);
  console.log(`✅ Promo codes seeded: ${defaultPromos.length}`);
}

async function seedSettings() {
  let settings = await Setting.findOne({ key: 'store' });

  if (!settings) {
    settings = new Setting({
      key: 'store',
      storeName: 'HotShot Caffeine',
      storeOpen: true,
      deliveryFee: 149,
      freeDeliveryAt: 2500,
      taxRate: 5,
      currency: 'Rs',
      phone: '+92 370 0257544',
      whatsappName: 'HotShot Caffeine',
      whatsappNumber: '+92 370 0257544',
      address: '24-C, MM Alam Road, Gulberg III, Lahore',
      email: 'hello@hotshotcaffeine.com',
      openingHours: 'Mon – Sun · 8:00 AM – 2:00 AM',
    });
    await settings.setPin(env.adminPin);
    await settings.save();
    console.log(`✅ Settings created. Default admin PIN: ${env.adminPin}`);
  } else {
    console.log('ℹ️  Settings already exist — kept current values and PIN.');
  }
}

async function printSummary() {
  const [categoryCount, productCount, reviewCount, slideCount, promoCount, orderCount] =
    await Promise.all([
      Category.countDocuments(),
      Product.countDocuments(),
      Review.countDocuments(),
      HeroSlide.countDocuments(),
      Promo.countDocuments(),
      Order.countDocuments(),
    ]);

  console.log('');
  console.log('  ┌─────────────────────────────────────────────┐');
  console.log('  │        MONGODB SEED COMPLETE — HOTSHOT       │');
  console.log('  └─────────────────────────────────────────────┘');
  console.log(`  Database : ${mongoose.connection.name}`);
  console.log(`  Host     : ${mongoose.connection.host}`);
  console.log(`  Categories : ${categoryCount}`);
  console.log(`  Products   : ${productCount}`);
  console.log(`  Reviews    : ${reviewCount}`);
  console.log(`  Hero slides: ${slideCount}`);
  console.log(`  Promo codes: ${promoCount}`);
  console.log(`  Orders     : ${orderCount}`);
  console.log('');
}

async function main() {
  try {
    await connectDatabase();
    if (fresh) await dropEverything();

    await seedCategories();
    await seedProducts();
    await seedReviews();
    await seedHeroSlides();
    await seedPromos();
    await seedSettings();
    await printSummary();
  } catch (error) {
    console.error('❌ Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

main();
