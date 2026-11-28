// test/blob-ops.test.mjs — Blob operation budget (2026-11-28): a save with a
// session snapshot is 2 writes, a second save within 30 min is 1, and the
// bank-order list is served from a 60 s cache between changes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./hooks.mjs', import.meta.url);
process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test';

const store = await import('../lib/dashboard-store.js');
const bank = await import('../lib/bank-orders.js');
const reset = () => { globalThis.__blob = new Map(); globalThis.__blobEtag = new Map(); globalThis.__blobAt = new Map(); globalThis.__blobOps = { put: 0, get: 0, list: 0, head: 0, del: 0 }; bank.clearBankListCache(); };
const ops = () => ({ ...globalThis.__blobOps });

test('save + snapshot = state write + snapshot write; the mark rides in the state', async () => {
  reset();
  await store.saveSections([{ section: 'orders', baseVersion: 0, data: [] }], { user: 't' });
  const before = ops();
  const r = await store.saveSections([{ section: 'orders', baseVersion: 1, data: [{ id: 'a' }] }], { user: 't', snapshot: true });
  const after = ops();
  assert.equal(r.snapshot.ok, true);
  assert.equal(after.put - before.put, 2, 'state + snapshot file');
  assert.equal(after.get - before.get, 1, 'one read of the state');
  const doc = await store.stateSnapshot();
  assert.equal(doc.meta.lastSnapshot.rev, doc.rev);
  const again = await store.saveSections([{ section: 'orders', baseVersion: 2, data: [{ id: 'b' }] }], { user: 't', snapshot: true });
  assert.equal(again.snapshot.skipped, 'recent');
  assert.equal(ops().put - after.put, 1, 'within 30 min: the save only');
});

test('bank-order list: cached between changes, cleared by a new order', async () => {
  reset();
  await bank.createBankOrder({ club: 'Aero', items: [], amount: 100, name: 'A', email: 'a@example.com' }).catch(() => null);
  const a = await bank.listBankOrders(); const l1 = ops().list;
  await bank.listBankOrders();
  assert.equal(ops().list, l1, 'second list served from cache');
  await bank.createBankOrder({ club: 'Aero', items: [], amount: 50, name: 'B', email: 'b@example.com' }).catch(() => null);
  const b = await bank.listBankOrders();
  assert.equal(ops().list, l1 + 1, 'a new order clears the cache');
  assert.ok(b.length >= a.length);
});

test('markAlerted: the first call writes, a repeat only reads', async () => {
  reset();
  await store.saveSections([{ section: 'orders', baseVersion: 0, data: [] }], { user: 't' });
  assert.equal(await store.markAlerted('stripecap-80:2026-11'), true);
  const p = ops().put;
  assert.equal(await store.markAlerted('stripecap-80:2026-11'), false);
  assert.equal(ops().put, p, 'no write for an alert already sent');
});
