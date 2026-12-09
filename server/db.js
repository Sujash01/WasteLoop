import dns from 'node:dns';
import { isIP } from 'node:net';
import mongoose from 'mongoose';

/** Extracts the target database name from a MongoDB URI, defaulting to 'wasteloop'. */
export function resolveDbName(uri) {
  const parsed = new URL(uri.replace(/^mongodb\+srv:/, 'https:').replace(/^mongodb:/, 'http:'));
  return parsed.pathname.replace(/^\/+/, '') || 'wasteloop';
}

/** Parses a comma-separated list of DNS server IPs, or returns null when unset. */
export function parseDnsServers(raw = process.env.MONGODB_DNS_SERVERS) {
  if (!raw || !raw.trim()) return null;
  const servers = raw.split(',').map(item => item.trim()).filter(Boolean);
  if (!servers.length) return null;
  for (const ip of servers) {
    if (!isIP(ip)) throw new Error('Invalid IP address in MONGODB_DNS_SERVERS: ' + ip);
  }
  return servers;
}

/**
 * Configures process-level DNS resolvers when MONGODB_DNS_SERVERS is set;
 * preserves system-default DNS when the variable is not configured.
 */
export function configureMongoDns(raw = process.env.MONGODB_DNS_SERVERS) {
  const servers = parseDnsServers(raw);
  if (servers) dns.setServers(servers);
  return { configured: Boolean(servers), servers: dns.getServers() };
}

/** Connects Mongoose using the configured URI, optional process DNS servers, and target database. */
export async function connectDatabase(uri, options = {}) {
  const { dnsServers, ...mongooseOptions } = options;
  configureMongoDns(dnsServers);
  const dbName = mongooseOptions.dbName ?? resolveDbName(uri);
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, ...mongooseOptions, dbName });
}
