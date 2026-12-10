import mongoose from 'mongoose';
import { grievanceStatuses, statuses, rates } from './domain.js';
import { COMPLAINT_TYPES, CONTACT_METHODS } from './waste-guide.js';

const { Schema, model } = mongoose;
const timestamps = { timestamps: true };
export const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  city: { type: String, required: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['citizen', 'collector'], default: 'citizen' }
}, timestamps));
const photo = new Schema({
  data: { type: Buffer, required: true },
  mime: { type: String, enum: ['image/webp'], required: true }
}, { _id: false });
const pickup = new Schema({
  id: { type: String, required: true, unique: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  citizenName: { type: String, required: true }, mobile: { type: String, required: true },
  email: { type: String, required: true }, city: { type: String, required: true },
  address: { type: String, required: true }, pincode: { type: String, required: true },
  mapPin: {
    type: new Schema({
      lat: { type: Number, required: true, min: -85, max: 85 },
      lng: { type: Number, required: true, min: -180, max: 180 }
    }, { _id: false })
  },
  wasteCategory: { type: String, enum: Object.keys(rates), required: true },
  weight: { type: Number, min: 1, max: 5000, required: true },
  pickupDate: { type: String, required: true }, remarks: String,
  status: { type: String, enum: statuses, default: statuses[0] },
  collectorName: String,
  points: { type: Number, min: 0, required: true },
  photo: { type: photo, select: false }
}, timestamps);
pickup.index({ owner: 1, createdAt: -1 });
pickup.index({ status: 1, createdAt: -1 });
export const Pickup = model('Pickup', pickup);
export const Contact = model('Contact', new Schema({
  name: { type: String, required: true }, email: { type: String, required: true },
  subject: { type: String, required: true }, message: { type: String, required: true }
}, timestamps));
const grievance = new Schema({
  id: { type: String, required: true, unique: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  pickupId: String,
  complaintType: { type: String, enum: COMPLAINT_TYPES, required: true },
  description: { type: String, required: true },
  contactMethod: { type: String, enum: CONTACT_METHODS, required: true },
  email: { type: String, required: true },
  mobile: String,
  status: { type: String, enum: grievanceStatuses, required: true },
  history: [{ _id: false, status: { type: String, enum: grievanceStatuses }, at: Date }]
}, timestamps);
grievance.index({ owner: 1, createdAt: -1 });
export const Grievance = model('Grievance', grievance);
