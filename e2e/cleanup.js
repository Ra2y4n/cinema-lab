import mongoose from 'mongoose';

export default async function cleanBrowserTestDatabase() {
  const database = process.env.CINEMA_E2E_DB;
  if (!/^cinema_e2e_[a-f0-9]{32}$/.test(database || '')) return;
  const client = new mongoose.mongo.MongoClient(process.env.CINEMA_E2E_MONGO_URI, {
    serverSelectionTimeoutMS: 5000
  });
  try {
    await client.connect();
    await client.db(database).dropDatabase();
  } finally {
    await client.close();
  }
}
