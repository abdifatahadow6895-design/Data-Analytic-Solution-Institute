import mongoose from 'mongoose';
import { env } from './env';

/**
 * Connects to MongoDB using Mongoose.
 */
export async function connectDatabase(
  uri: string = env.mongodbUri,
  options?: mongoose.ConnectOptions,
): Promise<void> {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, options);
  if (!env.isTest) {
    console.log('MongoDB connected successfully');
  }
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.connection.close();
}
