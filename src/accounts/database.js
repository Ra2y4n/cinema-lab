import mongoose from 'mongoose';
import { getAccountModels } from './models.js';

export async function connectCinemaDatabase(uri, { dbName } = {}) {
  const connection = mongoose.createConnection(uri, {
    autoIndex: true,
    dbName,
    maxPoolSize: 5,
    maxIdleTimeMS: 60_000,
    serverSelectionTimeoutMS: 5000
  });

  try {
    await connection.asPromise();
    await Promise.all(Object.values(getAccountModels(connection)).map(model => model.init()));
    return connection;
  } catch (error) {
    await connection.close().catch(() => {});
    throw error;
  }
}
