import { readFile } from 'node:fs/promises';
import { createClient } from 'redis';
import { centerInput } from './domain.js';

const centers = JSON.parse(await readFile(new URL('../data/recycling-centers.json', import.meta.url)));
const categories = [...new Set(centers.flatMap(center => center.accepts))].sort();

export function directoryRoutes(router, redisUrl) {
  const cache = redisUrl ? createClient({ url: redisUrl, disableOfflineQueue: true }) : null;
  if (cache) {
    cache.on('error', error => console.warn('Directory cache:', error.message));
    cache.connect().catch(error => console.warn(error.message));
  }
  router.get('/centers', async (req, res) => {
    const { q, category } = centerInput.parse(req.query);
    const term = q.toLowerCase();
    const key = 'wasteloop:centers:v1:' + JSON.stringify([term, category]);
    const cached = cache?.isReady ? await cache.get(key).catch(() => null) : null;
    const result = cached ? JSON.parse(cached) : {
      categories,
      items: centers.filter(center => (center.name + ' ' + center.city).toLowerCase().includes(term))
        .filter(center => !category || center.accepts.includes(category))
        .sort((a, b) => b.rating - a.rating)
    };
    if (!cached && cache?.isReady) void cache.set(key, JSON.stringify(result), { EX: 300 }).catch(() => {});
    res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=240').json(result);
  });
  return cache;
}
