import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canAdvance, idInput, listInput, pickup, registration, statuses } from '../server/domain.js';
import { currentPickupDate } from '../server/pickup-date.js';

const form = {
  citizenName: 'Demo Citizen', mobile: '9876543210', email: 'DEMO@example.test', city: 'Jaipur',
  address: '42 Demo Street', pincode: '302006', wasteCategory: 'Paper Waste', weight: '3.5',
  pickupDate: currentPickupDate()
};

test('validates and normalizes pickup form fields', () => {
  assert.equal(pickup.parse(form).weight, 3.5);
  assert.equal(pickup.parse(form).email, 'demo@example.test');
  for (const invalid of [{ ...form, status: 'Completed' }, { ...form, weight: 'Infinity' },
    { ...form, weight: '' }, { ...form, mobile: '123' }, { ...form, pickupDate: '2027-02-30' }]) {
    assert.equal(pickup.safeParse(invalid).success, false);
  }
});

test('allows today and future pickups and rejects past dates using the India calendar', () => {
  assert.equal(currentPickupDate(new Date('2026-12-09T18:29:59Z')), '2026-12-09');
  assert.equal(currentPickupDate(new Date('2026-12-09T18:30:00Z')), '2026-12-10');

  const today = currentPickupDate();
  const shift = days => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + days);
    return date.toISOString().slice(0, 10);
  };
  assert.equal(pickup.safeParse({ ...form, pickupDate: today }).success, true);
  assert.equal(pickup.safeParse({ ...form, pickupDate: shift(1) }).success, true);
  const past = pickup.safeParse({ ...form, pickupDate: shift(-1) });
  assert.equal(past.success, false);
  assert.deepEqual(past.error.issues[0].path, ['pickupDate']);
});

test('accepts an optional exact pickup pin and rejects invalid coordinates', () => {
  assert.equal(pickup.parse(form).mapPin, undefined);
  assert.equal(pickup.parse({ ...form, mapPin: '' }).mapPin, null);
  assert.deepEqual(pickup.parse({ ...form, mapPin: '30.7009,76.8632' }).mapPin, { lat: 30.7009, lng: 76.8632 });
  for (const mapPin of ['90,77', '30,181', '30,', '30,77,8']) {
    assert.equal(pickup.safeParse({ ...form, mapPin }).success, false);
  }
});

test('keeps role out of public signup and limits bcrypt passwords by byte size', () => {
  const input = { name: 'Citizen', email: 'demo@example.test', city: 'Jaipur', password: 'valid-course-demo' };
  assert.equal(registration.safeParse(input).success, true);
  assert.equal(registration.safeParse({ ...input, role: 'collector' }).success, false);
  assert.equal(registration.safeParse({ ...input, password: 'é'.repeat(40) }).success, false);
});

test('accepts bounded pagination and requires sequential pickup status changes', () => {
  assert.deepEqual(listInput.parse({ page: '2' }), { page: 2, limit: 10 });
  assert.equal(listInput.safeParse({ limit: '1000' }).success, false);
  assert.equal(idInput.parse({ id: 'wl-260101-a12345678901' }).id, 'WL-260101-A12345678901');
  assert.equal(canAdvance(statuses[0], statuses[1]), true);
  assert.equal(canAdvance(statuses[0], statuses[3]), false);
  assert.equal(canAdvance(statuses[3], statuses[2]), false);
});
