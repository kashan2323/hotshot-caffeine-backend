import mongoose from 'mongoose';
import env from './env.js';

mongoose.set('strictQuery', false);

export async function connectDatabase(uri = env.mongoUri) {
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      autoIndex: env.nodeEnv !== 'production',
    });

    const { host, name } = conn.connection;
    console.log(`✅ MongoDB connected → ${host}/${name}`);
    return conn;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    throw error;
  }
}

export async function disconnectDatabase() {
  await mongoose.connection.close();
  console.log('🔌 MongoDB connection closed');
}

export function databaseState() {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    host: mongoose.connection.host,
    database: mongoose.connection.name,
  };
}

export default mongoose;
