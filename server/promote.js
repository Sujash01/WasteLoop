import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDatabase } from './db.js';
import { User } from './models.js';

const email = z.string().trim().email().toLowerCase().parse(process.argv[2]);
await connectDatabase(z.string().regex(/^mongodb(?:\+srv)?:\/\//).parse(process.env.MONGODB_URI));
try {
  const result = await User.updateOne({ email }, { role: 'collector' });
  if (!result.matchedCount) throw new Error('Register this citizen account first.');
  console.log('Collector role assigned to ' + email);
} finally {
  await mongoose.disconnect();
}
