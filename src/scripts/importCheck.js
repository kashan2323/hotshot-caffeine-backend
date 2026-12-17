/**
 * Verifies every model, route, controller and seed catalog imports cleanly
 * without needing a MongoDB connection.
 * Usage: node src/scripts/importCheck.js
 */
async function main() {
  const appModule = await import('../app.js');
  const catalog = await import('../data/catalog.js');
  const models = await Promise.all([
    import('../models/Category.js'),
    import('../models/Product.js'),
    import('../models/Customer.js'),
    import('../models/Order.js'),
    import('../models/Message.js'),
    import('../models/Review.js'),
    import('../models/Report.js'),
    import('../models/Setting.js'),
    import('../models/Promo.js'),
    import('../models/HeroSlide.js'),
  ]);

  console.log('✅ Express app        :', typeof appModule.default);
  console.log('✅ Models loaded      :', models.length);
  console.log('✅ Categories         :', catalog.categories.length);
  console.log('✅ Products           :', catalog.products.length);
  console.log('✅ Reviews            :', catalog.reviews.length);
  console.log('✅ Hero slides        :', catalog.heroSlides.length);
  console.log('');
  console.log('🎉 ALL IMPORTS OK');
}

main().catch((error) => {
  console.error('❌ IMPORT CHECK FAILED:', error);
  process.exit(1);
});
