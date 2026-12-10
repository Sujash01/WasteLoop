import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import sharp from 'sharp';
import { io as connect } from 'socket.io-client';
import { createApp } from '../server/app.js';
import { connectDatabase } from '../server/db.js';
import { Contact, Grievance, Pickup, User } from '../server/models.js';
import { currentPickupDate } from '../server/pickup-date.js';

export async function verify(mongoUri) {
  if (!mongoUri) throw new Error('Set MONGODB_URI to a test MongoDB instance.');
  const dbName = 'wasteloop_test_' + randomUUID().replaceAll('-', '').slice(0, 16);
  const config = { jwtSecret: randomUUID() + randomUUID() };
  await connectDatabase(mongoUri, { dbName, dnsServers: process.env.MONGODB_DNS_SERVERS });
  const { io, server } = createApp(config);
  try {
    await Promise.all([Pickup.init(), User.init(), Grievance.init()]);
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const origin = 'http://127.0.0.1:' + server.address().port;
    async function request(path, status, { method, body, cookie, headers } = {}) {
      const response = await fetch(origin + '/api' + path, {
        method, body: body instanceof FormData ? body : JSON.stringify(body),
        headers: { ...(body && !(body instanceof FormData) && { 'Content-Type': 'application/json' }),
          ...(cookie && { Cookie: cookie }), ...headers }
      });
      assert.equal(response.status, status, path + ' ' + (method ?? 'GET') + ' ' +
        (response.status !== status ? await response.clone().text() : ''));
      return response;
    }

    async function register(name, email) {
      const response = await request('/auth/register', 201, { method: 'POST', body: {
        name, email, city: 'Jaipur', password: 'course-test-password'
      } });
      assert.match(response.headers.get('set-cookie'), /HttpOnly/i);
      return response.headers.get('set-cookie').split(';')[0];
    }
    const owner = await register('Demo Citizen', 'owner@example.test');
    const outsider = await register('Other Citizen', 'other@example.test');
    const collector = await register('Demo Collector', 'collector@example.test');
    await User.updateOne({ email: 'collector@example.test' }, { role: 'collector' });
    assert.match((await User.findOne({ email: 'owner@example.test' }).select('+passwordHash')).passwordHash, /^\$2[aby]\$/);

    await request('/pickup-areas/560001', 401);
    const { center } = await (await request('/pickup-areas/560001', 200, { cookie: owner })).json();
    assert.ok(center.lat > 12.9 && center.lat < 13.1 && center.lng > 77.5 && center.lng < 77.7);
    assert.equal((await (await request('/pickup-areas/000000', 200, { cookie: owner })).json()).center, null);

    const form = {
      citizenName: 'Demo Citizen', email: 'owner@example.test', city: 'Jaipur', mobile: '9876543210',
      address: '42 Demo Street', pincode: '302006', wasteCategory: 'Paper Waste', weight: 3,
      pickupDate: currentPickupDate(new Date(Date.now() + 86_400_000)), remarks: 'Old newspaper'
    };
    await request('/pickups', 401);
    await request('/pickups', 403, { cookie: owner, headers: { Origin: 'https://other.example.test' } });
    const pastDate = { ...form, pickupDate: '2020-01-01' };
    const rejectedBooking = await request('/pickups', 400, { method: 'POST', body: pastDate, cookie: owner });
    assert.match((await rejectedBooking.json()).error.message, /Choose today or a future date/);
    const bad = new FormData();
    Object.entries(form).forEach(([key, value]) => bad.set(key, value));
    bad.set('photo', new Blob(['hello'], { type: 'image/png' }), 'fake.png');
    await request('/pickups', 400, { method: 'POST', body: bad, cookie: owner });

    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: 'green' } }).png().toBuffer();
    bad.set('photo', new Blob([png], { type: 'image/png' }), 'valid.png');
    const pickup = await (await request('/pickups', 201, { method: 'POST', body: bad, cookie: owner })).json();
    const path = '/pickups/' + pickup.id;
    assert.equal(pickup.hasPhoto, true);
    assert.equal(pickup.status, 'Pending');
    assert.equal((await request(path + '/photo', 200, { cookie: owner })).headers.get('content-type'), 'image/webp');
    await request(path + '/photo', 404, { cookie: outsider });
    assert.match(await (await request(path + '/receipt', 200, { cookie: owner })).text(), /Pickup receipt/);
    await request(path + '/certificate', 409, { cookie: owner });
    await request(path, 404, { cookie: outsider });
    await request(path, 400, { method: 'PUT', body: pastDate, cookie: owner });
    await request(path, 200, { method: 'PUT', body: { ...form, weight: 4 }, cookie: owner });
    await request(path + '/status', 403, { method: 'PATCH', body: { status: 'Collector Assigned' }, cookie: owner });
    await request(path + '/status', 409, { method: 'PATCH', body: { status: 'Completed' }, cookie: collector });

    const sockets = [];
    try {
      for (const cookie of [owner, outsider]) {
        const socket = connect(origin, { extraHeaders: { Cookie: cookie }, reconnection: false });
        sockets.push(socket);
        await Promise.race([once(socket, 'connect'), once(socket, 'connect_error').then(([error]) => { throw error; })]);
      }
      let leaked = false;
      sockets[1].on('pickup:changed', () => { leaked = true; });
      for (const status of ['Collector Assigned', 'In Progress', 'Completed']) {
        const update = once(sockets[0], 'pickup:changed', { signal: AbortSignal.timeout(3000) });
        await request(path + '/status', 200, { method: 'PATCH', body: { status }, cookie: collector });
        assert.deepEqual(await update, [{ id: pickup.id, status, deleted: false }]);
      }
      assert.equal(leaked, false);
    } finally {
      sockets.forEach(socket => socket.disconnect());
    }

    const summary = await (await request('/dashboard', 200, { cookie: owner })).json();
    assert.equal(summary.points, 36);
    assert.equal(summary.completed, 1);
    const completed = await (await request(path, 200, { cookie: owner })).json();
    assert.equal(completed.collectorName, 'Demo Collector');
    assert.match(await (await request(path + '/certificate', 200, { cookie: owner })).text(), /Recycling Certificate/);
    await request(path + '/certificate', 404, { cookie: outsider });
    const impact = await (await request('/impact', 200)).json();
    assert.equal(impact.completed, 1);
    assert.equal(impact.weightKg, 4);
    assert.equal(impact.carbonKg, 4.4);
    assert.equal((await (await request('/dashboard/impact', 200, { cookie: outsider })).json()).completed, 0);
    const guide = await (await request('/waste-guide?q=charger', 200)).json();
    assert.ok(guide.items.some(item => item.id === 'mobile-phone'));

    const complaint = { complaintType: 'Pickup Delay', description: 'The collection was delayed.',
      pickupId: pickup.id, contactMethod: 'Email' };
    await request('/grievances', 400, { method: 'POST', body: complaint, cookie: outsider });
    const filed = await (await request('/grievances', 201, { method: 'POST', body: complaint, cookie: owner })).json();
    assert.equal(filed.status, 'Submitted');
    const grievancePath = '/grievances/' + filed.id;
    await request(grievancePath, 404, { cookie: outsider });
    assert.deepEqual((await (await request('/grievances', 200, { cookie: outsider })).json()).items, []);
    const advance = { method: 'PATCH', body: { status: 'Under Review' } };
    await request(grievancePath + '/status', 403, { ...advance, cookie: owner });
    await request(grievancePath + '/status', 200, { ...advance, cookie: collector });
    await request(grievancePath + '/status', 409, { ...advance, cookie: collector });
    const tracked = await (await request(grievancePath, 200, { cookie: owner })).json();
    assert.deepEqual(tracked.history.map(entry => entry.status), ['Submitted', 'Under Review']);

    const leaflet = await fetch(origin + '/media/leaflet/leaflet.js');
    assert.equal(leaflet.status, 200);
    assert.match(leaflet.headers.get('content-security-policy'), /https:\/\/tile\.openstreetmap\.org/);
    assert.match(await leaflet.text(), /Leaflet 1\.9\.4/);
    const list = await (await request('/pickups?page=1&limit=1&status=Completed', 200, { cookie: owner })).json();
    assert.equal(list.items[0].hasPhoto, true);
    assert.equal(list.total, 1);
    const leaders = await (await request('/leaderboard?q=Demo', 200)).json();
    assert.deepEqual(leaders, [{ name: 'Demo', city: 'Jaipur', points: 36 }]);
    assert.deepEqual(await (await request('/leaderboard?q=%2E%2A', 200)).json(), []);
    assert.equal((await (await request('/centers?category=Wet%20Waste', 200)).json()).items.length, 1);
    await request(path, 409, { method: 'DELETE', cookie: owner });

    const pinnedForm = new FormData();
    for (const [name, value] of Object.entries(form)) pinnedForm.set(name, value);
    pinnedForm.set('mapPin', '26.91,75.79');
    const pending = await (await request('/pickups', 201, { method: 'POST', body: pinnedForm, cookie: owner })).json();
    const pendingPath = '/pickups/' + pending.id;
    const savedPin = await (await request(pendingPath, 200, { cookie: owner })).json();
    assert.deepEqual(savedPin.mapPin, { lat: 26.91, lng: 75.79 });
    const updatedAddress = await (await request(pendingPath, 200, {
      method: 'PUT', body: { ...form, address: '84 Demo Street' }, cookie: owner
    })).json();
    assert.equal(updatedAddress.mapPin, undefined);
    await request(pendingPath, 204, { method: 'DELETE', cookie: owner });
    await request(pendingPath, 404, { cookie: owner });
    await request('/contact', 204, { method: 'POST', body: {
      name: 'Demo Citizen', email: 'owner@example.test', subject: 'Demo message', message: 'Testing the support form.'
    } });
    assert.equal(await Contact.countDocuments(), 1);
    await request('/auth/login', 401, { method: 'POST', body: { email: 'owner@example.test', password: 'wrong' } });
    await request('/auth/login', 200, { method: 'POST', body: { email: 'owner@example.test', password: 'course-test-password' } });
    await request('/auth/logout', 204, { method: 'POST', cookie: owner });
    console.log('Verified MongoDB CRUD, account isolation, uploads, real-time status, grievances, certificates, impact, guide, and map assets.');
  } finally {
    await io.close();
    try {
      await mongoose.connection.dropDatabase();
    } catch (error) {
      if (error?.code !== 8000 && error?.codeName !== 'Unauthorized') throw error;
      for (const model of [Contact, Grievance, Pickup, User]) {
        await model.collection.drop().catch(() => {});
      }
    } finally {
      await mongoose.disconnect();
    }
  }
}

if (process.argv[1]?.endsWith('integration.js')) await verify(process.env.MONGODB_URI);
