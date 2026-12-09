import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import { grievanceInput, grievanceStatuses, listInput } from './domain.js';
import { problem } from './http.js';
import { Grievance, Pickup } from './models.js';
import { COMPLAINT_TYPES, CONTACT_METHODS } from './waste-guide.js';

const pagination = listInput.omit({ status: true });
const id = z.string().trim().toUpperCase().regex(/^GRV-[0-9A-F]{16}$/);
const updateInput = z.object({ status: z.enum(grievanceStatuses) }).strict();
const visibleTo = user => user.role === 'collector' ? {} : { owner: user._id };
const publicFields = 'id pickupId complaintType description contactMethod email mobile status history createdAt';
const publicGrievance = complaint => Object.fromEntries(
  publicFields.split(' ').map(field => [field, complaint[field]])
);

export function grievanceRoutes(router, requireUser, writeLimit) {
  router.get('/grievances', requireUser, async (req, res) => {
    const { page, limit } = pagination.parse(req.query);
    const filter = visibleTo(req.user);
    const [items, total] = await Promise.all([
      Grievance.find(filter).select(publicFields).sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit).limit(limit).lean(),
      Grievance.countDocuments(filter)
    ]);
    res.json({ items: items.map(publicGrievance), page, limit, total, statuses: grievanceStatuses,
      complaintTypes: COMPLAINT_TYPES, contactMethods: CONTACT_METHODS });
  });

  router.post('/grievances', requireUser, writeLimit, async (req, res) => {
    const details = grievanceInput.parse(req.body);
    if (details.pickupId && !await Pickup.exists({ id: details.pickupId, owner: req.user._id })) {
      throw problem(400, 'Choose a pickup from your account.');
    }
    const status = grievanceStatuses[0];
    const complaint = await Grievance.create({
      ...details, id: 'GRV-' + randomBytes(8).toString('hex').toUpperCase(),
      email: req.user.email, owner: req.user._id, status, history: [{ status, at: new Date() }]
    });
    res.status(201).json(publicGrievance(complaint));
  });

  router.get('/grievances/:id', requireUser, async (req, res) => {
    const complaint = await Grievance.findOne({ id: id.parse(req.params.id), ...visibleTo(req.user) }).lean();
    if (!complaint) throw problem(404, 'Grievance not found.');
    res.json(publicGrievance(complaint));
  });

  router.patch('/grievances/:id/status', requireUser, writeLimit, async (req, res) => {
    if (req.user.role !== 'collector') throw problem(403, 'Only collectors can update grievance status.');
    const grievanceId = id.parse(req.params.id);
    const { status } = updateInput.parse(req.body);
    const previous = await Grievance.findOne({ id: grievanceId }).select('status').lean();
    if (!previous) throw problem(404, 'Grievance not found.');
    if (status !== grievanceStatuses[grievanceStatuses.indexOf(previous.status) + 1]) {
      throw problem(409, 'Select the next grievance status.');
    }
    const updated = await Grievance.findOneAndUpdate({ id: grievanceId, status: previous.status }, {
      $set: { status }, $push: { history: { status, at: new Date() } }
    }, { new: true, runValidators: true });
    if (!updated) throw problem(409, 'Grievance status changed. Refresh and try again.');
    res.json(publicGrievance(updated));
  });
}
