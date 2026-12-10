import { z } from 'zod';
import { currentPickupDate } from './pickup-date.js';
import { COMPLAINT_TYPES, CONTACT_METHODS } from './waste-guide.js';

export const rates = {
  'Dry Waste': 10, 'Wet Waste': 6, 'Plastic Waste': 14, 'Paper Waste': 9,
  'Metal Waste': 16, 'Glass Waste': 5, 'E-Waste': 22, 'Hazardous Waste': 24
};
export const statuses = ['Pending', 'Collector Assigned', 'In Progress', 'Completed'];
export const grievanceStatuses = ['Submitted', 'Under Review', 'Assigned', 'Resolved'];
const text = (min, max) => z.string().trim().min(min).max(max);
const email = z.string().trim().email().max(254).toLowerCase();

export const login = z.object({ email, password: z.string().min(1).max(72) }).strict();
export const registration = login.extend({
  name: text(2, 100), city: text(2, 80),
  password: z.string().min(8).refine(value => Buffer.byteLength(value) <= 72, 'Password exceeds 72 bytes.')
}).strict();
export const pincode = z.string().trim().regex(/^\d{6}$/);
const mapPin = z.union([z.literal('').transform(() => null),
  z.string().regex(/^-?\d+(?:\.\d+)?,-?\d+(?:\.\d+)?$/)
    .transform(value => value.split(',').map(Number))
    .pipe(z.tuple([z.number().min(-85).max(85), z.number().min(-180).max(180)]))
    .transform(([lat, lng]) => ({ lat, lng }))
]).optional();
export const pickup = z.object({
  citizenName: text(2, 100), mobile: z.string().trim().regex(/^[6-9]\d{9}$/), email,
  city: text(2, 80), address: text(8, 300), pincode, mapPin,
  wasteCategory: z.enum(Object.keys(rates)),
  weight: z.union([z.number(), z.string().trim().min(1)]).pipe(z.coerce.number().finite().min(1).max(5000)),
  pickupDate: z.string().date().refine(date => date >= currentPickupDate(), 'Choose today or a future date.'),
  remarks: text(0, 500).default('')
}).strict();
export const contact = z.object({
  name: text(2, 100), email, subject: text(2, 150), message: text(10, 2000)
}).strict();
export const statusInput = z.object({ status: z.enum(statuses) }).strict();
export const idInput = z.object({
  id: z.string().trim().toUpperCase().regex(/^WL-\d{6}-[0-9A-F]{12}$/)
}).strict();
export const grievanceInput = z.object({
  complaintType: z.enum(COMPLAINT_TYPES),
  description: text(15, 2000),
  pickupId: z.union([z.literal(''), idInput.shape.id]).default(''),
  contactMethod: z.enum(CONTACT_METHODS),
  mobile: z.union([z.literal(''), z.string().trim().regex(/^[6-9]\d{9}$/)]).default('')
}).strict().refine(value => value.contactMethod === 'Email' || value.mobile, {
  path: ['mobile'], message: 'Enter a valid mobile number for this contact method.'
});
export const listInput = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.enum(statuses).optional()
}).strict();
export const centerInput = z.object({
  q: text(0, 100).default(''), category: text(0, 60).default('')
}).strict();
export const rankInput = centerInput.omit({ category: true }).extend({
  sort: z.enum(['points', 'city']).default('points')
}).strict();
export const classification = z.object({ description: text(3, 300) }).strict();
export function canAdvance(current, next) {
  const index = statuses.indexOf(current);
  return index >= 0 && index + 1 < statuses.length && statuses[index + 1] === next;
}
