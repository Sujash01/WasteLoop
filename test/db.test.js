import dns from 'node:dns';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { configureMongoDns, parseDnsServers, resolveDbName } from '../server/db.js';

test('resolveDbName targets wasteloop when URI omits a database path', () => {
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.example.net/?retryWrites=true'), 'wasteloop');
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.example.net'), 'wasteloop');
  assert.equal(resolveDbName('mongodb+srv://user:pass@cluster.example.net/wasteloop?retryWrites=true'), 'wasteloop');
  assert.equal(resolveDbName('mongodb://127.0.0.1:27017/custom_db'), 'custom_db');
});

test('parseDnsServers returns null when unset and validates IP lists', () => {
  assert.equal(parseDnsServers(undefined), null);
  assert.equal(parseDnsServers('   '), null);
  assert.deepEqual(parseDnsServers('8.8.8.8, 8.8.4.4'), ['8.8.8.8', '8.8.4.4']);
  assert.throws(() => parseDnsServers('8.8.8.8, not-an-ip'), /Invalid IP address/);
});

test('configureMongoDns preserves system DNS when unset and applies configured servers', () => {
  const initial = dns.getServers();
  try {
    const untouched = configureMongoDns(undefined);
    assert.equal(untouched.configured, false);
    assert.deepEqual(untouched.servers, initial);

    const applied = configureMongoDns('8.8.8.8,8.8.4.4');
    assert.equal(applied.configured, true);
    assert.deepEqual(applied.servers, ['8.8.8.8', '8.8.4.4']);
  } finally {
    dns.setServers(initial);
  }
});
