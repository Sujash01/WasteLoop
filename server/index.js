import { loadEnvFile } from 'node:process';
import mongoose from 'mongoose';
import { z } from 'zod';
import { createApp } from './app.js';
import { connectDatabase } from './db.js';
import { Contact, Grievance, Pickup, User } from './models.js';

try {
  loadEnvFile(new URL('../.env', import.meta.url));
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
}

const parse = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  MONGODB_URI: z.string().regex(/^mongodb(?:\+srv)?:\/\//),
  MONGODB_DNS_SERVERS: z.string().optional(),
  JWT_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.string().url().optional(),
  REDIS_URL: z.string().url().optional(),
  CLASSIFIER_URL: z.string().url().optional(),
  COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).optional()
});
const env = parse.parse(Object.fromEntries(Object.entries(process.env).filter(([, value]) => value !== '')));
await connectDatabase(env.MONGODB_URI, { dnsServers: env.MONGODB_DNS_SERVERS });
await Promise.all([Pickup.init(), User.init(), Contact.init(), Grievance.init()]);
const { server, io, cache } = createApp({
  jwtSecret: env.JWT_SECRET, clientOrigin: env.CLIENT_ORIGIN, redisUrl: env.REDIS_URL,
  classifierUrl: env.CLASSIFIER_URL, secure: env.COOKIE_SECURE === 'true', trustProxy: env.TRUST_PROXY_HOPS
});
server.listen(env.PORT, () => console.log(`WasteLoop listening at http://localhost:${env.PORT}`));
async function stop() {
  await io.close();
  if (cache?.isOpen) cache.destroy();
  await mongoose.disconnect();
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
