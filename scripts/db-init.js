import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDatabase } from '../server/db.js';
import { Contact, Pickup, User } from '../server/models.js';

const uriSchema = z.string().regex(/^mongodb(?:\+srv)?:\/\//);
const jwtSchema = z.string().min(32);

export async function initializeDatabase({
  mongoUri = process.env.MONGODB_URI,
  jwtSecret = process.env.JWT_SECRET
} = {}) {
  if (!mongoUri || !uriSchema.safeParse(mongoUri).success) {
    throw new Error('MONGODB_URI is missing or invalid (must start with mongodb:// or mongodb+srv://).');
  }

  const jwtValid = Boolean(jwtSecret && jwtSchema.safeParse(jwtSecret).success);

  await connectDatabase(mongoUri);

  try {
    const existing = new Set(
      (await mongoose.connection.db.listCollections({}, { nameOnly: true }).toArray()).map(c => c.name)
    );

    const models = [User, Pickup, Contact];
    const summary = [];

    for (const model of models) {
      const name = model.collection.collectionName;
      const existed = existing.has(name);
      if (!existed) {
        await model.createCollection();
      }
      await model.init();
      const indexes = await model.collection.indexes();
      const documents = await model.estimatedDocumentCount();
      summary.push({
        model: model.modelName,
        collection: name,
        status: existed ? 'existing' : 'created',
        documents,
        indexes: indexes.map(({ name: indexName, key, unique }) => ({
          name: indexName,
          key,
          unique: Boolean(unique)
        }))
      });
    }

    return {
      database: mongoose.connection.name,
      jwtSecretConfigured: jwtValid,
      collections: summary
    };
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1]?.endsWith('db-init.js')) {
  const result = await initializeDatabase();
  console.log(JSON.stringify(result, null, 2));
}
