import { randomBytes } from 'node:crypto';
import multer from 'multer';
import sharp from 'sharp';
import { idInput, listInput, pickup, rates, statusInput, statuses, canAdvance } from './domain.js';
import { Pickup } from './models.js';
import { problem } from './http.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 10, fieldSize: 2048 }
}).single('photo');

async function readPhoto(file) {
  if (!file) return undefined;
  try {
    const image = sharp(file.buffer, { limitInputPixels: 16_000_000 });
    const { format } = await image.metadata();
    if (!['jpeg', 'png', 'webp'].includes(format)) throw new Error('Invalid image format');
    const data = await image.rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp().toBuffer();
    return { data, mime: 'image/webp' };
  } catch {
    throw problem(400, 'Upload a valid JPEG, PNG, or WebP photo.');
  }
}

const fields = 'id owner citizenName mobile email city address pincode wasteCategory weight pickupDate remarks status collectorName points createdAt updatedAt';
const resultFields = {
  ...Object.fromEntries(fields.split(' ').map(field => [field, 1])),
  hasPhoto: { $ne: [{ $type: '$photo' }, 'missing'] }
};
const publicPickup = (doc, hasPhoto) => {
  const { _id, __v, owner, photo, ...rest } = doc.toObject ? doc.toObject() : doc;
  return { ...rest, hasPhoto: hasPhoto ?? doc.hasPhoto ?? Boolean(photo) };
};
const allowed = (user, id) => user.role === 'collector' ? { id } : { id, owner: user._id };
const calculate = ({ weight, wasteCategory }) => Math.round(weight * rates[wasteCategory]);
const newId = () => 'WL-' + new Date().toISOString().slice(2, 10).replaceAll('-', '') + '-' + randomBytes(6).toString('hex').toUpperCase();

export function pickupRoutes(router, requireUser, publisher, uploadLimiter) {
  async function lookup(req) {
    const { id } = idInput.parse(req.params);
    const match = allowed(req.user, id);
    const [doc] = await Pickup.aggregate([
      { $match: match },
      { $project: resultFields }
    ]);
    if (!doc) throw problem(404, 'Pickup request not found.');
    return publicPickup(doc);
  }

  router.get('/pickups', requireUser, async (req, res) => {
    const { page, limit, status } = listInput.parse(req.query);
    const query = req.user.role === 'collector' ? {} : { owner: req.user._id };
    if (status) query.status = status;
    const [docs, total] = await Promise.all([
      Pickup.aggregate([
        { $match: query }, { $sort: { createdAt: -1, _id: -1 } },
        { $skip: (page - 1) * limit }, { $limit: limit }, { $project: resultFields }
      ]),
      Pickup.countDocuments(query)
    ]);
    res.json({ items: docs.map(doc => publicPickup(doc)), page, limit, total });
  });

  router.post('/pickups', requireUser, uploadLimiter, upload, async (req, res) => {
    const details = pickup.parse(req.body);
    const photo = await readPhoto(req.file);
    const doc = await Pickup.create({ ...details, id: newId(), owner: req.user._id, points: calculate(details), photo });
    res.status(201).json(publicPickup(doc));
  });

  router.get('/pickups/:id', requireUser, async (req, res) => res.json(await lookup(req)));

  router.put('/pickups/:id', requireUser, uploadLimiter, upload, async (req, res) => {
    const previous = await lookup(req);
    const details = pickup.parse(req.body);
    const photo = await readPhoto(req.file);
    const doc = await Pickup.findOneAndUpdate(
      { ...allowed(req.user, previous.id), status: statuses[0] },
      { ...details, points: calculate(details), ...(photo ? { photo } : {}) },
      { new: true, runValidators: true }
    );
    if (!doc) throw problem(409, 'Only pending requests can be edited.');
    publisher(doc);
    res.json(publicPickup(doc, Boolean(photo) || previous.hasPhoto));
  });

  router.patch('/pickups/:id/status', requireUser, async (req, res) => {
    if (req.user.role !== 'collector') throw problem(403, 'Only collectors can update pickup status.');
    const previous = await lookup(req);
    const { status } = statusInput.parse(req.body);
    if (!canAdvance(previous.status, status)) throw problem(409, 'Select the next pickup status.');
    const changes = { status, ...(status === 'Collector Assigned' ? { collectorName: req.user.name } : {}) };
    const doc = await Pickup.findOneAndUpdate({ id: previous.id, status: previous.status }, changes, { new: true });
    if (!doc) throw problem(409, 'Pickup status changed. Refresh and try again.');
    publisher(doc);
    res.json(publicPickup(doc, previous.hasPhoto));
  });

  router.delete('/pickups/:id', requireUser, async (req, res) => {
    const previous = await lookup(req);
    const doc = await Pickup.findOneAndDelete({ ...allowed(req.user, previous.id), status: statuses[0] });
    if (!doc) throw problem(409, 'Only pending requests can be cancelled.');
    publisher(doc, true);
    res.sendStatus(204);
  });

  router.get('/pickups/:id/photo', requireUser, async (req, res) => {
    const { id } = idInput.parse(req.params);
    const doc = await Pickup.findOne(allowed(req.user, id)).select('+photo');
    if (!doc?.photo) throw problem(404, 'Photo not found.');
    res.type(doc.photo.mime).send(doc.photo.data);
  });

  router.get('/pickups/:id/receipt', requireUser, async (req, res) => {
    res.render('receipt', { pickup: await lookup(req) });
  });

  router.get('/pickups/:id/certificate', requireUser, async (req, res) => {
    const pickup = await lookup(req);
    if (pickup.status !== 'Completed') throw problem(409, 'A certificate is available after the pickup is completed.');
    res.render('certificate', { pickup });
  });
}
