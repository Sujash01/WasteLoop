import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { Server } from 'socket.io';
import { authRoutes } from './auth.js';
import { pickupRoutes } from './pickups.js';
import { directoryRoutes } from './directory.js';
import { Contact, Pickup } from './models.js';
import { classification, contact, rankInput, centerInput } from './domain.js';
import { errorResponse, problem } from './http.js';
import { grievanceRoutes } from './grievances.js';
import { pickupImpact } from './impact.js';
import { searchWasteGuide } from './waste-guide.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = fileURLToPath(new URL('../dist/', import.meta.url));

const limiter = (limit, windowMs) => rateLimit({
  limit, windowMs, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (req, res, next) => next(problem(429, 'Too many requests. Try again shortly.'))
});

export function createApp(config) {
  const app = express();
  const server = createServer(app);
  app.disable('x-powered-by');
  if (config.trustProxy !== undefined) app.set('trust proxy', config.trustProxy);
  app.set('view engine', 'ejs');
  app.set('views', root + 'server/views');
  app.use((req, res, next) => {
    req.id = randomUUID();
    res.set('X-Request-Id', req.id);
    next();
  });
  app.use(helmet({
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    contentSecurityPolicy: { directives: {
      upgradeInsecureRequests: config.secure ? [] : null,
      connectSrc: ["'self'", ...(config.secure ? [] : ['ws:'])],
      imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org']
    } }
  }));
  app.use(compression(), cookieParser(), express.json({ limit: '32kb' }));
  app.use('/media', express.static(root + 'assets'));
  app.use('/styles', express.static(root + 'css'));

  const api = express.Router();
  const auth = authRoutes(api, config.jwtSecret, config.secure, limiter(20, 15 * 60 * 1000));
  const allowedOrigin = (origin, host, protocol) => !origin ||
    origin === config.clientOrigin || origin === protocol + '://' + host;
  const io = new Server(server, {
    cors: { origin: config.clientOrigin || false, credentials: true },
    allowRequest: (req, callback) => callback(null, allowedOrigin(
      req.headers.origin, req.headers.host, config.secure ? 'https' : 'http'
    ))
  });
  io.use(async (socket, next) => {
    try {
      const cookies = Object.fromEntries((socket.request.headers.cookie ?? '').split(';').map(part => part.trim().split('=')));
      socket.data.session = await auth.sessionForToken(cookies[auth.cookie]);
      next();
    } catch {
      next(new Error('Sign in to continue.'));
    }
  });
  io.on('connection', socket => {
    const { user: { id, role }, expiresAt } = socket.data.session;
    socket.join('user:' + id);
    if (role === 'collector') socket.join('collectors');
    const timer = setTimeout(() => socket.disconnect(true), Math.max(0, expiresAt - Date.now()));
    timer.unref();
    socket.on('disconnect', () => clearTimeout(timer));
  });

  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!allowedOrigin(req.get('Origin'), req.get('Host'), req.protocol)) {
      return next(problem(403, 'Origin is not allowed.'));
    }
    next();
  }, cors({ origin: config.clientOrigin || false, credentials: true }), limiter(180, 60_000), api);

  api.get('/live', (req, res) => res.json({ status: 'ok' }));
  api.get('/health', (req, res, next) => {
    if (mongoose.connection.readyState !== 1) return next(problem(503, 'Database is unavailable.'));
    res.json({ status: 'ok' });
  });
  const cache = directoryRoutes(api, config.redisUrl);
  pickupRoutes(api, auth.requireUser, (doc, deleted = false) => {
    io.to('user:' + doc.owner).to('collectors').emit('pickup:changed', { id: doc.id, status: doc.status, deleted });
  }, limiter(30, 60_000));
  grievanceRoutes(api, auth.requireUser, limiter(30, 60_000));
  api.get('/waste-guide', (req, res) => {
    const { q } = centerInput.omit({ category: true }).parse(req.query);
    res.json({ items: searchWasteGuide(q) });
  });
  api.get('/impact', async (req, res) => res.json(await pickupImpact()));
  api.get('/dashboard/impact', auth.requireUser, async (req, res) => res.json(await pickupImpact(req.user._id)));
  api.post('/contact', limiter(5, 15 * 60 * 1000), async (req, res) => {
    await Contact.create(contact.parse(req.body));
    res.sendStatus(204);
  });
  api.get('/dashboard', auth.requireUser, async (req, res) => {
    const [summary] = await Pickup.aggregate([
      { $match: { owner: req.user._id } },
      { $group: { _id: null, completed: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] } },
        total: { $sum: 1 }, points: { $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, '$points', 0] } } } }
    ]);
    const { completed = 0, total = 0, points = 0 } = summary ?? {};
    res.json({ name: req.user.name, completed, pending: total - completed, points,
      certificates: completed >= 5 ? ['Community Recycling Contributor', 'First Completed Pickup'] :
        completed ? ['First Completed Pickup'] : [] });
  });
  api.get('/leaderboard', async (req, res) => {
    const { q, sort } = rankInput.parse(req.query);
    const result = await Pickup.aggregate([
      { $match: { status: 'Completed' } },
      { $group: { _id: '$owner', points: { $sum: '$points' } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { _id: 0, name: { $arrayElemAt: [{ $split: ['$user.name', ' '] }, 0] }, city: '$user.city', points: 1 } },
      ...(q ? [{ $match: { $or: ['name', 'city'].map(field => ({
        [field]: { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
      })) } }] : []),
      { $sort: sort === 'city' ? { city: 1, points: -1, name: 1 } : { points: -1, name: 1, city: 1 } },
      { $limit: 100 }
    ]);
    res.json(result);
  });
  api.post('/classify', auth.requireUser, limiter(20, 60_000), async (req, res) => {
    const data = classification.parse(req.body);
    if (!config.classifierUrl) throw problem(503, 'The waste classifier is unavailable.');
    try {
      const response = await fetch(new URL('/predict', config.classifierUrl), {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data), signal: AbortSignal.timeout(2500)
      });
      if (!response.ok) throw new Error('Classifier response failed');
      res.json(await response.json());
    } catch {
      throw problem(503, 'The waste classifier is unavailable.');
    }
  });
  api.use((req, res, next) => next(problem(404, 'API route not found.')));
  if (existsSync(dist + 'index.html')) {
    app.use(express.static(dist, { index: false }));
    app.get(['/', '/{*page}'], (req, res) => res.sendFile(dist + 'index.html'));
  } else {
    app.get('/', (req, res) => res.type('text').send('WasteLoop API is running. Build the client or run the Vite dev server.'));
  }
  app.use(errorResponse);
  return { app, server, io, cache };
}
