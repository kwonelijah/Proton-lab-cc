// test/money-gbp.test.mjs — revenue in pounds as landed (euro orders at the
// day's Stripe rate), partial refunds reducing revenue, and the invoice rules
// that stop money being counted twice (2026-11-27). Offline mocks only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';
register('./hooks.mjs', import.meta.url);

process.env.proton_export_key = 'k';
process.env.BLOB_READ_WRITE_TOKEN = 'vercel_blob_rw_test';
process.env.SESSION_SECRET = 'w'.repeat(48);

const { buildFeed, moneyGbp } = await import('../api/admin.js');
const { invoiceConflict, applyInvoice } = await import('../lib/dashboard-store.js');
const { buildWeeklySummary } = await import('../lib/weekly-summary.js');

const now = Math.floor(Date.now() / 1000);
const pi = (id, extra = {}) => ({ id, status: 'succeeded', amount: 10000, amount_received: 10000, currency: 'gbp', created: now - 3600,
  metadata: { items: JSON.stringify([['sunset-jersey', 'M', 1]]), customer_email: 'a@example.com', customer_phone: '1' }, ...extra });
const ch = (amount, refunded, bt) => ({ id: 'ch', amount, amount_refunded: refunded, refunds: { data: [] }, balance_transaction: bt });

test('moneyGbp: GBP as is; EUR from the balance transaction; partial refund off at the same rate', () => {
  assert.deepEqual(moneyGbp(pi('a', { latest_charge: ch(10000, 0, { currency: 'gbp', amount: 10000 }) })), { fx: 1, amountGbp: 100, refundedGbp: 0, netGbp: 100 });
  const eur = moneyGbp(pi('b', { currency: 'eur', latest_charge: ch(10000, 2000, { currency: 'gbp', amount: 8600, exchange_rate: 0.86 }) }));
  assert.deepEqual(eur, { fx: 0.86, amountGbp: 86, refundedGbp: 17.2, netGbp: 68.8 });
  assert.equal(moneyGbp(pi('c', { currency: 'eur', latest_charge: ch(10000, 0, null) })).netGbp, null, 'not settled → £ unknown, never guessed');
});

test('feed year total: £ as landed, less partial refunds; full refunds out', async () => {
  globalThis.__blob = new Map(); globalThis.__blobEtag = new Map(); globalThis.__blobAt = new Map();
  globalThis.__stripe = { pis: [], sessions: [], lineItems: {}, refunds: [], disputes: [], payouts: [], balance: { available: [], pending: [] }, updates: [] };
  globalThis.__stripe.pis.push(
    pi('pi_gbp', { latest_charge: ch(10000, 0, { currency: 'gbp', amount: 10000 }) }),
    pi('pi_part', { latest_charge: ch(10000, 2500, { currency: 'gbp', amount: 10000 }) }),
    pi('pi_eur', { currency: 'eur', latest_charge: ch(10000, 0, { currency: 'gbp', amount: 8500 }) }),
    pi('pi_full', { latest_charge: ch(10000, 10000, { currency: 'gbp', amount: 10000 }) }),
  );
  const f = await buildFeed(365, { lookupContacts: false });
  assert.equal(f.totals.retailRevenue, 100 + 75 + 85);
  const part = f.awaiting.find((o) => o.id === 'pi_part');
  assert.deepEqual([part.refunded, part.netGbp], ['partial', 75]);
});

test('invoices: club-shop / other-invoice / paid deals are held; a new invoice never inherits a paid date', () => {
  assert.equal(invoiceConflict({ paidVia: 'stripe' }, '00040'), 'paid through the club shop');
  assert.equal(invoiceConflict({ paidVia: 'invoice', invoiceNo: '00031' }, '00040'), 'already has invoice 00031');
  assert.equal(invoiceConflict({ paidVia: 'invoice', invoicePaidDate: '2026-03-01' }, '00040'), 'already marked paid');
  assert.equal(invoiceConflict({ paidVia: '', club: 'New' }, '00040'), '');
  assert.equal(invoiceConflict({ paidVia: 'invoice', invoiceNo: '00040', invoicePaidDate: '2026-11-01' }, '00040'), '', 're-linking the same invoice is fine');
  const o = applyInvoice({ paidVia: 'invoice', invoiceNo: '00031', invoicePaidDate: '2026-03-01', docs: [] }, { no: '00040', total: 620, date: '2026-11-27' });
  assert.deepEqual([o.invoiceNo, o.invoiceAmount, o.invoicePaidDate], ['00040', '620.00', '']);
  const same = applyInvoice({ paidVia: 'invoice', invoiceNo: '00040', invoicePaidDate: '2026-11-20', docs: [] }, { no: '00040', total: 620 });
  assert.equal(same.invoicePaidDate, '2026-11-20', 'same invoice keeps its paid date');
});

test('weekly summary: a settled euro order counts in £, net of its partial refund', () => {
  const NOW = new Date('2026-11-30T09:00:00Z');
  const feed = { awaiting: [
    { id: 'g', date: '2026-11-24T10:00:00Z', amount: '100.00', symbol: '£', club: '', netGbp: 75 },
    { id: 'e', date: '2026-11-25T10:00:00Z', amount: '60.00', symbol: '€', club: '', netGbp: 51.6 },
  ], dispatched: [] };
  const m = buildWeeklySummary({ state: { orders: [] }, feed, clubs: [], today: { sections: [], summary: 'All clear' } }, NOW);
  assert.match(m.subject, /£126\.60 from 2 orders/);
  assert.doesNotMatch(m.html, /€60/);
});

test('contacts: looked up once, stamped on the PaymentIntent, never looked up again', async () => {
  globalThis.__blob = new Map(); globalThis.__blobEtag = new Map(); globalThis.__blobAt = new Map();
  globalThis.__stripe = { pis: [], sessions: [], lineItems: {}, refunds: [], disputes: [], payouts: [], balance: { available: [], pending: [] }, updates: [] };
  globalThis.__stripe.pis.push(
    { ...pi('pi_c1'), metadata: { items: '[]' } },
    { ...pi('pi_c2'), metadata: { items: '[]' } },
  );
  globalThis.__stripe.sessions.push({ id: 'cs1', created: now - 3600, status: 'complete', payment_intent: 'pi_c1', customer_details: { email: 'z@example.com', phone: '+44 1', name: 'Zed' } });
  const f1 = await buildFeed(365, {});
  assert.equal(f1.awaiting.find((o) => o.id === 'pi_c1').email, 'z@example.com');
  const ups = globalThis.__stripe.updates.map((u) => [u.id, u.params.metadata.contact_checked, u.params.metadata.customer_email || '']).sort();
  assert.deepEqual(ups, [['pi_c1', '1', 'z@example.com'], ['pi_c2', '1', '']]);
  globalThis.__stripe.updates = [];
  const f2 = await buildFeed(365, {});
  assert.equal(globalThis.__stripe.updates.length, 0, 'no second lookup');
  assert.equal(f2.awaiting.find((o) => o.id === 'pi_c1').email, 'z@example.com', 'read from metadata now');
});
