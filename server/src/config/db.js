import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const connStr = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/studyverse';
    
    // Attempt standard connection first
    try {
      const conn = await mongoose.connect(connStr, {
        serverSelectionTimeoutMS: 3000,
      });
      console.log(`[MongoDB Connected]: ${conn.connection.host}`);
      return;
    } catch (err) {
      console.log('[MongoDB Local/Atlas direct connection failed. Falling back to MongoDB Memory Server...]');
    }

    // Fallback to Mongo Memory Server for instant out-of-the-box local operation
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    const conn = await mongoose.connect(uri);
    console.log(`[MongoDB Memory Server Started]: ${conn.connection.host}`);
  } catch (error) {
    console.error(`Database Connection Error: ${error.message}`);
    process.exit(1);
  }
};
