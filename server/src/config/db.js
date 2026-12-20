import mongoose from 'mongoose';

const sanitizeErrorMessage = (message) =>
  String(message || '').replace(/\/\/[^@\s]+@/, '//***:***@');

export const connectDB = async () => {
  const connStr = process.env.MONGODB_URI;

  if (!connStr || !connStr.trim()) {
    const error = new Error(
      'MONGODB_URI is missing. Set MONGODB_URI in server/.env (local) or in your hosting environment variables (e.g., Render).'
    );
    console.error(`[MongoDB Config Error]: ${error.message}`);
    throw error;
  }

  try {
    console.log('[MongoDB]: Connecting using MONGODB_URI...');
    const conn = await mongoose.connect(connStr.trim(), {
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`[MongoDB Connected]: ${conn.connection.host} (db: ${conn.connection.name})`);
    return conn;
  } catch (error) {
    console.error('[MongoDB Connection Error]:', {
      name: error.name,
      code: error.code,
      message: sanitizeErrorMessage(error.message),
    });
    throw error;
  }
};
