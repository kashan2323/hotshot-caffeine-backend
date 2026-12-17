/**
 * Prints a quick overview of the connected MongoDB database.
 * Usage: npm run db:check
 */
import mongoose from 'mongoose';
import { connectDatabase, disconnectDatabase } from '../config/db.js';

async function main() {
  await connectDatabase();

  const db = mongoose.connection.db;
  const collections = await db.listCollections().toArray();

  console.log('');
  console.log(`📦 Database: ${db.databaseName}`);
  console.log(`🌐 Host: ${mongoose.connection.host}`);
  console.log(`🗂️  Collections: ${collections.length}`);
  console.log('');

  for (const { name } of collections.sort((a, b) => a.name.localeCompare(b.name))) {
    // eslint-disable-next-line no-await-in-loop
    const count = await db.collection(name).countDocuments();
    console.log(`  • ${name.padEnd(18)} ${String(count).padStart(6)} docs`);
  }

  const indexes = await Promise.all(
    collections.map(async ({ name }) => ({
      name,
      indexes: (await db.collection(name).indexes()).map((index) => index.name),
    })),
  );

  console.log('');
  console.log('🔑 Indexes:');
  for (const { name, indexes: idx } of indexes) {
    if (idx.length) console.log(`  • ${name}: ${idx.join(', ')}`);
  }

  console.log('');
  await disconnectDatabase();
}

main().catch((error) => {
  console.error('❌ DB check failed:', error.message);
  process.exit(1);
});
