// api/admin.js
// Key-protected dispatch admin page. Reads paid orders straight from Stripe
// (the system of record — no database), splits them into awaiting/dispatched,
// and lets the team mark a parcel dispatched with its Evri tracking number.
//
// Marking an order dispatched:
//   1. sends the customer the dispatch email (with tracking link),
//   2. schedules the post-delivery thank-you via Resend for +5 days,
//   3. stamps dispatched_at + tracking into the PaymentIntent metadata so the
//      order can't be double-sent and the state is visible in Stripe.
//
// Usage:
//   GET  /api/admin?key=<proton_export_key>&since=60   — the admin page
//   GET  /api/admin?key=<key>&format=json              — order data as JSON
//        (consumed by the local order dashboard's Web Shop tab)
//   GET  /api/admin?key=<key>&action=clubs             — club-shop name /
//        handle / password / url per club (dashboard order editor)
//   POST /api/admin?key=<proton_export_key>            — {pi, tracking, service?} action
//        (POSTed by the page's buttons and the dashboard)
//   POST {action:'update-order', pi, items?, shipping?} — rewrite a paid
//        order's sizes / delivery address (dashboard "Edit sizes / address")
//   POST {action:'mark-paid', id, paid}     — bank-transfer order: record the
//        transfer as received (emails the customer) / undo a mistaken tick
//   POST {action:'cancel-order', id}        — void an UNPAID bank-transfer order
//
// Bank-transfer orders (lib/bank-orders.js, ids `bt_NNNNN`) ride the same
// feed and the same actions as Stripe orders — every `pi` is routed by its
// prefix — so the dashboard treats both alike, bar the payment tick.
//
// CORS is open (auth is the key param, not the origin) because the order
// dashboard runs from a local file:// page whose Origin is "null".

import Stripe from 'stripe';
import {
  sendOrderConfirmation,
  sendOrderDispatched,
  sendOrderDelivered,
  sendOrderInProduction,
  sendReviewRequest,
  sendSampleDispatched,
  sendRiderKitDispatched,
  sendBankTransferReceived,
  sendBankTransferPaid,
} from '../lib/email.js';
import { readStock, applyAndCommit } from '../lib/stock.js';
import { readClubs } from '../lib/clubs.js';
import {
  decodeItems,
  encodeItems,
  blankItems,
  summariseItems,
  loadProductMap,
  CHECKOUT_MAX_LINES,
  effectiveShipping,
  shippingOverrideMetadata,
} from '../lib/order-items.js';
import {
  isBankOrderId,
  isStoreConfigured,
  bankDetails,
  getBankOrder,
  listBankOrders,
  updateBankOrder,
  feedEntry as bankFeedEntry,
  emailOrder as bankEmailOrder,
} from '../lib/bank-orders.js';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  authorize,
  checkLogin,
  makeSessionToken,
  sessionCookie,
  clearCookie,
  getSession,
  privatePageHeaders,
  loginRetryAfter,
  recordLoginFailure,
  clearLoginFailures,
} from '../lib/auth.js';
import {
  readAll,
  saveSections,
  countOf,
  countsOf,
  usage as storeUsage, usageLevel,
  snapshot as storeSnapshot,
  listBackups,
  readBackup,
  readBackupText,
  restore as storeRestore,
  historyFor,
  patchOrder,
  invoiceDeal, invoiceConflict, applyInvoice, markAlerted,
  stateSnapshot,
  patchMetaExported as patchStateMeta,
} from '../lib/dashboard-store.js';
import { uploadDoc, openDoc, trashDoc } from '../lib/docs.js';
import { subscribe as pushSubscribe, unsubscribe as pushUnsubscribe, notifyAll, vapidConfigured, vapidPublicKey, deviceCount } from '../lib/push.js';
import { Readable } from 'node:stream';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

// Thank-you email lands this many days after dispatch.
const THANK_YOU_DELAY_DAYS = 5;

// Review request lands this many days after dispatch: kit lands around
// dispatch+5 (the thank-you's own assumption), plus two weeks on the road.
// Must stay within Resend's 30-day scheduling ceiling.
const REVIEW_DELAY_DAYS = 19;

// Delivery services the dashboard may set on an order — the keys used by
// config/shipping.js, plus the two no-parcel methods the webhook records:
// 'club' (one consignment to the club's distributor, CLUB_DELIVERY_CLUBS) and
// 'collection' (member collects from the club committee,
// COLLECTION_OPTION_CLUBS). Anything else is ignored and the order keeps
// whatever checkout recorded (or 'standard').
const SHIPPING_METHODS = ['standard', 'next-day', 'international', 'club', 'collection'];

// Optional POST actions this deploy understands, advertised on the JSON feed.
// The dashboard shows a feature's button only when the backend it is talking
// to lists the action — a dashboard updated ahead of the backend must never
// send a POST the old code would misread (an unknown action used to fall
// through to the dispatch path and email the customer).
const ADMIN_CAPABILITIES = ['update-order', 'analytics', 'bank-transfer', 'state', 'refunds'];   // 'analytics' = /api/analytics is deployed; 'bank-transfer' = feed carries bank-transfer orders + mark-paid / cancel-order / send kind:'bank-received'
function shippingMethodOf(v) {
  return SHIPPING_METHODS.includes(v) ? v : null;
}

// Same deterministic order number used in the order emails (webhook.js).
function orderNumber(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) % 100000;
  }
  return String(h).padStart(5, '0');
}

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

// Line items from the PaymentIntent metadata (both the chunked tuple format and
// the legacy single JSON value) — lib/order-items.js.
function parseLineItems(meta) {
  return decodeItems(meta);
}

// "Name (Size) ×qty, …" — the dashboard parses this string for item counts and
// writes it into the Evri CSV, so it is never truncated here.
function itemsSummary(meta) {
  const items = parseLineItems(meta);
  if (items.length) return summariseItems(items, Infinity);
  return meta?.product || '—';
}

// Minor-unit metadata (pence — webhook.js stamps shipping_amount/discount_amount)
// → the same "12.34" string format as entry.amount. Absent/malformed → null so
// the dashboard can tell "unknown" from zero.
function moneyFromMinor(v) {
  if (v == null || v === '' || !/^\d+$/.test(String(v))) return null;
  return (Number(v) / 100).toFixed(2);
}

// Structured line items for the dashboard feed, each priced the way checkout
// resolved it: clubPrices[club_handle] ?? eur ?? base (unitAmount stays in
// minor units). club_handle may be a comma-joined list for a multi-club cart —
// the first handle priced the club lines.
function feedLineItems(items, meta, currency) {
  if (!items.length) return [];
  let map = {};
  try { map = loadProductMap(); } catch { /* the feed must not fail over the map */ }
  const clubKey = (meta?.club_handle || '').split(',')[0].trim();
  const isEur = currency === 'eur';
  return items.map((li) => {
    const product = map[li.handle];
    const unitAmount =
      product?.clubPrices?.[clubKey]?.unitAmount ??
      (isEur ? product?.eur?.unitAmount : undefined) ??
      product?.unitAmount ?? null;
    return { handle: li.handle, name: li.name, size: li.size, qty: li.qty, unitAmount };
  });
}

// Address fields as the dashboard feed presents them (addr / address / place /
// shippingName), from the order's effective delivery address (the ship_*
// override if the address was corrected after purchase, else the checkout block). Shared by the GET
// feed and the update-order response so an edit repaints exactly what a
// reload would show.
function feedAddress(p) {
  const ship = effectiveShipping(p);
  const raw = ship?.address || {};
  const addr = {
    line1: raw.line1 || '',
    line2: raw.line2 || '',
    city: raw.city || '',
    state: raw.state || '',
    postal_code: raw.postal_code || '',
    country: raw.country || '',
  };
  return {
    addr,
    address: [addr.line1, addr.line2, addr.city, addr.state, addr.postal_code, addr.country]
      .filter(Boolean)
      .join(', '),
    place: [addr.city, addr.postal_code].filter(Boolean).join(', ') || '—',
    shippingName: ship?.name || '',
  };
}

// ── update-order input validation ────────────────────────────────────────
// The dashboard sends back the handles it received from the feed, so a handle
// is checked for shape only (a product since removed from the catalogue must
// still be editable); sizes are free text the way checkout records them
// ("Men's M — White"); quantity is a whole number ≥ 1 — a line the member no
// longer wants is simply left out of the list.
const HANDLE_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const SIZE_MAX = 80;
function normaliseEditLines(items) {
  if (!Array.isArray(items) || !items.length) return { error: 'items must be a non-empty array' };
  if (items.length > CHECKOUT_MAX_LINES) return { error: `Too many lines (${items.length}); max ${CHECKOUT_MAX_LINES}` };
  const lines = [];
  for (const [i, l] of items.entries()) {
    const handle = typeof l?.handle === 'string' ? l.handle.trim() : '';
    if (!HANDLE_RE.test(handle)) return { error: `Line ${i + 1}: invalid product handle "${handle}"` };
    const size = typeof l.size === 'string' ? l.size.trim() : '';
    if (size.length > SIZE_MAX) return { error: `Line ${i + 1}: size is too long (max ${SIZE_MAX} characters)` };
    const qty = Number(l.qty ?? l.quantity);
    if (!Number.isInteger(qty) || qty < 1 || qty > 999) return { error: `Line ${i + 1}: quantity must be a whole number from 1 to 999` };
    lines.push({ handle, size, quantity: qty });
  }
  return { lines };
}

// Validates the complete corrected address: name + line1 + postcode + a
// 2-letter country are required; optional fields stay '' so the override
// written from it clears anything stale. Stripe rejects `shipping` updates on
// a succeeded PaymentIntent, so the result is stored as ship_* metadata
// (lib/order-items.js shippingOverrideMetadata) that every address reader
// prefers via effectiveShipping(); the phone on the order is untouched.
function normaliseEditShipping(s) {
  if (!s || typeof s !== 'object' || !s.address || typeof s.address !== 'object') {
    return { error: 'shipping needs a name and an address' };
  }
  const str = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
  const name = str(s.name, 100);
  const a = s.address;
  const country = typeof a.country === 'string' ? a.country.trim().toUpperCase() : '';
  const address = {
    line1: str(a.line1, 200),
    line2: str(a.line2, 200),
    city: str(a.city, 100),
    state: str(a.state, 100),
    postal_code: str(a.postal_code, 20),
    country,
  };
  if (!name) return { error: 'Recipient name is required' };
  if (!address.line1) return { error: 'Address line 1 is required' };
  if (!address.postal_code) return { error: 'Postcode is required' };
  if (!/^[A-Z]{2}$/.test(country)) return { error: 'Country must be a 2-letter ISO code (e.g. GB)' };
  return { shipping: { name, address } };
}

// The dispatch trio — dispatch email now, thank-you at +5 days, review
// request at +19 — shared by the Stripe and bank-transfer dispatch paths.
// Returns the scheduling stamps the caller records on the order.
async function dispatchEmails(order, dispatch) {
  const sent = await sendOrderDispatched(order, dispatch);
  if (!sent.ok) return { sent };
  const scheduledAt = new Date(Date.now() + THANK_YOU_DELAY_DAYS * 86400000).toISOString();
  const thankYou = await sendOrderDelivered(order, { scheduledAt });
  if (!thankYou.ok) console.error('Thank-you scheduling failed for', order.id, thankYou);
  const reviewAt = new Date(Date.now() + REVIEW_DELAY_DAYS * 86400000).toISOString();
  const review = await sendReviewRequest(order, { scheduledAt: reviewAt });
  if (!review.ok) console.error('Review request scheduling failed for', order.id, review);
  return { sent, thankYou, review, scheduledAt, reviewAt };
}

// The fields update-order echoes so the dashboard can patch its cached row —
// for a bank-transfer record, straight from its feed entry.
function bankFeedPatch(rec) {
  const e = bankFeedEntry(rec);
  return { items: e.items, lineItems: e.lineItems, addr: e.addr, address: e.address, place: e.place, shippingName: e.shippingName };
}

// Re-prices an edited bank-transfer line list the way the order was priced:
// the club override from the product map, else the catalogue price, else the
// unit price already on file for that handle (a product since removed).
function repriceBankLines(lines, rec) {
  let map = {};
  try { map = loadProductMap(); } catch { /* keep prior prices */ }
  const clubKey = String(rec.clubHandle || '').split(',')[0].trim();
  const prior = new Map((rec.lines || []).map((l) => [l.handle, l]));
  return lines.map((l) => {
    const product = map[l.handle];
    const unitAmount = product?.clubPrices?.[clubKey]?.unitAmount ?? product?.unitAmount ?? prior.get(l.handle)?.unitAmount ?? null;
    return { handle: l.handle, name: product?.name || prior.get(l.handle)?.name || l.handle, size: l.size, qty: l.quantity, unitAmount };
  });
}

// Builds the order object the email templates expect — same shape as
// webhook.js, including the checkout-session lookup for the email address
// the customer typed on the Stripe hosted page.
async function buildOrder(payment) {
  let customer = null;
  try {
    const sessions = await stripe.checkout.sessions.list({ payment_intent: payment.id, limit: 1 });
    customer = sessions.data[0]?.customer_details || null;
  } catch (err) {
    console.error('Could not fetch checkout session for customer details:', err.message);
  }

  const meta = payment.metadata || {};
  const club = meta.club || 'N/A';
  const number = orderNumber(payment.id);
  const shipping = effectiveShipping(payment);

  return {
    id: payment.id,
    ref: club && club !== 'N/A' ? `${club} #${number}` : `Order #${number}`,
    number,
    amount: (payment.amount / 100).toFixed(2),
    currency: payment.currency.toUpperCase(),
    email: customer?.email || payment.receipt_email || meta.email || 'N/A',
    name: customer?.name || meta.name || shipping?.name || 'N/A',
    phone: customer?.phone || shipping?.phone || meta.phone || 'N/A',
    club,
    product: meta.product || 'N/A',
    lineItems: parseLineItems(meta),
    shipping,
    shippingMethod: meta.shipping_method || 'standard',
    date: new Date(payment.created * 1000).toISOString(),
  };
}

// ─── Page rendering (exported for local preview/testing) ────────────────────

export function renderPage({ awaiting, dispatched, key, since }) {
  const row = (o, controls) => `
      <tr data-pi="${esc(o.id)}">
        <td><strong>${esc(o.ref)}</strong><br><span class="sub">${esc(o.date.slice(0, 10))}</span></td>
        <td>${esc(o.name)}<br><span class="sub">${esc(o.email)}</span></td>
        <td>${esc(o.items)}</td>
        <td>${esc(o.place)}</td>
        <td>${o.symbol || '£'}${esc(o.amount)}</td>
        <td>${controls}</td>
      </tr>`;

  const awaitingRows = awaiting
    .map((o) =>
      row(
        o,
        `<span class="controls"><input type="text" placeholder="Evri tracking no." aria-label="Tracking number for ${esc(o.ref)}">
         <button type="button" onclick="markDispatched(this)">Mark dispatched</button></span>
         <span class="status"></span>`
      )
    )
    .join('');

  const dispatchedRows = dispatched
    .map((o) =>
      row(o, `<span class="done">✓ ${esc(o.dispatchedAt.slice(0, 10))}</span><br><span class="sub">${esc(o.tracking || 'no tracking')}</span>`)
    )
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="robots" content="noindex,nofollow">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Proton Lab — Dispatch</title>
<style>
  body { font-family: Helvetica, Arial, sans-serif; background: #fafafa; color: #0a0a0a; margin: 0; padding: 32px 24px; }
  .wrap { max-width: 1000px; margin: 0 auto; }
  h1 { font-family: Georgia, serif; font-weight: normal; font-size: 26px; margin: 0 0 4px 0; }
  .sub { color: #6b6b6b; font-size: 12px; }
  h2 { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #6b6b6b; border-top: 1px solid #e8e8e8; padding-top: 16px; margin: 40px 0 8px 0; font-weight: normal; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  td { padding: 10px 12px 10px 0; border-bottom: 1px solid #e8e8e8; vertical-align: top; }
  input[type=text] { border: 1px solid #c8c8c8; background: #fff; padding: 9px 10px; font-size: 12px; width: 170px; }
  input[type=text]:focus { outline: none; border-color: #0a0a0a; }
  button { background: #0a0a0a; color: #fafafa; border: 0; padding: 10px 14px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; cursor: pointer; }
  button:disabled { opacity: 0.4; cursor: not-allowed; }
  .controls { display: inline-flex; gap: 8px; }
  .status { display: block; font-size: 12px; margin-top: 6px; }
  .status.ok { color: #0a0a0a; } .status.err { color: #dc2626; }
  .done { font-size: 13px; }
  .empty { color: #6b6b6b; font-size: 13px; padding: 14px 0; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Dispatch</h1>
  <p class="sub">Orders from the last ${esc(since)} days, read live from Stripe. Marking a parcel dispatched emails the customer their tracking link and schedules the thank-you email for ${THANK_YOU_DELAY_DAYS} days later and the review request for ${REVIEW_DELAY_DAYS} days later.</p>

  <h2>Awaiting dispatch (${awaiting.length})</h2>
  <table>${awaitingRows || ''}</table>
  ${awaitingRows ? '' : '<p class="empty">Nothing waiting — all caught up.</p>'}

  <h2>Dispatched (${dispatched.length})</h2>
  <table>${dispatchedRows || ''}</table>
  ${dispatchedRows ? '' : '<p class="empty">No dispatched orders in this window.</p>'}
</div>
<script>
  async function markDispatched(btn) {
    const tr = btn.closest('tr');
    const status = tr.querySelector('.status');
    const tracking = tr.querySelector('input').value.trim();
    if (!tracking && !confirm('No tracking number entered — send the dispatch email without a tracking link?')) return;
    btn.disabled = true;
    status.textContent = 'Sending…';
    status.className = 'status';
    try {
      const res = await fetch(location.pathname + '?key=' + encodeURIComponent(${JSON.stringify(String(key ?? '')).replace(/</g, '\\u003c')}), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pi: tr.dataset.pi, tracking }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed');
      status.textContent = '✓ Dispatch email sent, thank-you scheduled';
      status.className = 'status ok';
      tr.querySelector('.controls').remove();
    } catch (e) {
      status.textContent = e.message;
      status.className = 'status err';
      btn.disabled = false;
    }
  }
</script>
</body>
</html>`;
}

// ─── Hosted dashboard pages ──────────────────────────────────────────────────
// Files live in ../dashboard (vercel.json includeFiles). Read per cold start.

const VIEW_FILES = {
  app: { file: 'index.html', type: 'text/html; charset=utf-8', auth: true },
  login: { file: 'login.html', type: 'text/html; charset=utf-8' },
  sw: { file: 'sw.js', type: 'text/javascript; charset=utf-8' },
  sync: { file: 'sync-layer.js', type: 'text/javascript; charset=utf-8' },
  today: { file: '../lib/today.cjs', type: 'text/javascript; charset=utf-8' },
  evri: { file: '../lib/evri-match.cjs', type: 'text/javascript; charset=utf-8' },
  analytics: { file: 'analytics.js', type: 'text/javascript; charset=utf-8', auth: true },   // the Analytics tab, loaded on demand
  manifest: { file: 'manifest.json', type: 'application/manifest+json' },
  icon: { file: 'icon.png', type: 'image/png', binary: true },
};
const viewCache = new Map();
function readView(file, binary) {
  if (!viewCache.has(file)) {
    const p = fileURLToPath(new URL(`../dashboard/${file}`, import.meta.url));
    viewCache.set(file, fs.readFileSync(p, binary ? undefined : 'utf8'));
  }
  return viewCache.get(file);
}

function serveView(req, res, view) {
  const v = VIEW_FILES[view];
  if (!v) return res.status(404).json({ error: 'Not found' });
  privatePageHeaders(res);
  let session = null;
  try { session = getSession(req); } catch (err) { console.error('session check failed', err?.message); }
  if (v.auth && !session) {
    res.setHeader('Location', '/login');
    return res.status(302).send('');
  }
  if (view === 'login' && session) {
    res.setHeader('Location', '/dashboard');
    return res.status(302).send('');
  }
  if (view === 'sw') res.setHeader('Service-Worker-Allowed', '/');
  if (view === 'sw' || view === 'sync' || view === 'today' || view === 'evri' || view === 'analytics') res.setHeader('Cache-Control', 'no-cache');
  if (view === 'icon' || view === 'manifest') res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Content-Type', v.type);
  return res.status(200).send(readView(v.file, v.binary));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function handleLogin(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.headers['x-pl'] !== '1') return res.status(403).json({ error: 'Missing X-PL header' });
  if (req.body.action === 'logout') {
    res.setHeader('Set-Cookie', clearCookie(req));
    return res.status(200).json({ ok: true });
  }
  if (!process.env.SESSION_SECRET || !process.env.DASHBOARD_USERS) {
    return res.status(503).json({ error: 'Login not configured (SESSION_SECRET / DASHBOARD_USERS)' });
  }
  const wait = loginRetryAfter(req, req.body.u);
  if (wait) {
    res.setHeader('Retry-After', String(wait));
    return res.status(429).json({ error: `Too many attempts — try again in ${Math.ceil(wait / 60)} min` });
  }
  const started = Date.now();
  const user = await checkLogin(req.body.u, req.body.password).catch(() => null);
  if (!user) {
    recordLoginFailure(req, req.body.u);
    await sleep(Math.max(0, 800 - (Date.now() - started)));
    return res.status(401).json({ error: 'Wrong username or password' });
  }
  clearLoginFailures(req, req.body.u);
  res.setHeader('Set-Cookie', sessionCookie(req, makeSessionToken(user)));
  return res.status(200).json({ ok: true, user: { u: user.u, role: user.role } });
}

// The order feed (Stripe + bank-transfer orders, split awaiting/dispatched)
// — the dashboard's JSON feed and the morning Today digest (api/stock-sync.js).
// The feed reads at most this many PaymentIntents (every attempt in the
// period counts, abandoned checkouts too). stripeList tells the dashboard how
// close it is; 80% / 95% raise a Today banner + one push each (2026-11-28).
export const STRIPE_LIST_CAP = 1000;
export async function buildFeed(days = 60, { lookupContacts = true, window = 0 } = {}) {
  const sinceTs = Math.floor(Date.now() / 1000) - days * 86400;

  let payments;
  try {
    payments = await stripe.paymentIntents
      // latest_charge (+ its refunds) is expanded so refunds show without extra
      // calls (2026-11-27): a fully refunded order leaves awaiting/dispatched.
      // Its balance_transaction gives the £ that landed (euro orders at that
      // day's Stripe rate) → moneyGbp().
      .list({ created: { gte: sinceTs }, limit: 100, expand: ['data.latest_charge.refunds', 'data.latest_charge.balance_transaction'] })
      .autoPagingToArray({ limit: STRIPE_LIST_CAP });
  } catch (err) {
    console.error('Stripe list error:', err);
    const e = new Error('Failed to read orders from Stripe'); e.status = 502; throw e;
  }

  const awaiting = [];
  const dispatched = [];
  const refunded = [];   // fully refunded Stripe orders — past, out of dispatch
  const needLookup = [];
  for (const p of payments) {
    if (p.status !== 'succeeded') continue;
    const meta = p.metadata || {};
    const lineItems = parseLineItems(meta);
    const club = meta.club || '';
    const number = orderNumber(p.id);
    const ship = effectiveShipping(p);
    const entry = {
      id: p.id,
      club,
      ref: club ? `${club} #${number}` : `Order #${number}`,
      date: new Date(p.created * 1000).toISOString(),
      name: meta.customer_name || ship?.name || meta.name || '—',
      email: meta.customer_email || p.receipt_email || meta.email || '',
      phone: meta.customer_phone || ship?.phone || meta.phone || '',
      ...feedAddress(p),   // addr, address, place, shippingName
      items: lineItems.length ? summariseItems(lineItems, Infinity) : meta?.product || '—',
      clubHandle: meta.club_handle || '',
      lineItems: feedLineItems(lineItems, meta, p.currency),
      shippingAmount: moneyFromMinor(meta.shipping_amount),
      discountAmount: moneyFromMinor(meta.discount_amount),
      promoCode: meta.promo_code || '',
      amount: (p.amount / 100).toFixed(2),
      symbol: p.currency === 'eur' ? '€' : '£',
      service: meta.shipping_method || 'standard',
      productionAt: meta.production_notified_at || null,
      dispatchedAt: meta.dispatched_at || null,
      deliveredAt: meta.delivered_at || null,
      tracking: meta.tracking || null,
      ...refundInfo(p),
      ...moneyGbp(p),
    };
    if ((!entry.email || !entry.phone) && !meta.contact_checked) needLookup.push(entry);
    if (entry.refunded === 'full') refunded.push(entry);
    else (meta.dispatched_at ? dispatched : awaiting).push(entry);
  }

  // Bank-transfer orders (lib/bank-orders.js) join the same two lists, in
  // date order with the Stripe ones, so the dashboard shows one set of
  // orders. Cancelled ones stay out. `bank` tells the dashboard whether the
  // store and the account details are configured (its setup notice).
  const bank = { store: isStoreConfigured() ? 'ok' : 'unconfigured', details: !!bankDetails() };
  if (bank.store === 'ok') {
    try {
      for (const rec of await listBankOrders()) {
        if (rec.cancelledAt) continue;
        const entry = bankFeedEntry(rec);
        (entry.dispatchedAt ? dispatched : awaiting).push(entry);
      }
      const newestFirst = (a, b) => String(b.date).localeCompare(String(a.date));
      awaiting.sort(newestFirst);
      dispatched.sort(newestFirst);
    } catch (err) {
      console.error('bank orders unavailable:', err.message);
      bank.store = 'error';
      bank.error = String(err.message || err).slice(0, 200);
    }
  }

  // Speed (2026-11-27): the dashboard asks for a year (so revenue totals are
  // whole) but only needs RECENT finished retail orders on screen. With
  // `window`, retail orders dispatched / refunded longer ago than that are
  // dropped after the year's retail total is taken; club orders are all kept
  // (their club pages total each order window). Contact lookups then run only
  // on what is returned.
  const isClub = (o) => !!o.clubHandle || (!!o.club && o.club !== 'Proton Lab' && o.club !== 'N/A');
  const totals = { retailRevenue: 0, retailOrders: 0, days };
  // £, net of partial refunds (full refunds are already out of both lists).
  for (const o of awaiting.concat(dispatched)) if (!isClub(o)) { totals.retailRevenue += o.netGbp != null ? o.netGbp : (Number(o.amount) || 0); totals.retailOrders++; }
  totals.retailRevenue = Math.round(totals.retailRevenue * 100) / 100;
  let shown = { dispatched, refunded };
  if (window > 0) {
    const cutoff = new Date(Date.now() - window * 86400e3).toISOString();
    const recent = (o, when) => isClub(o) || String(when || o.date || '') >= cutoff;
    shown = { dispatched: dispatched.filter((o) => recent(o, o.dispatchedAt)), refunded: refunded.filter((o) => recent(o, o.refundedAt)) };
  }
  const keep = new Set(awaiting.concat(shown.dispatched, shown.refunded));
  needLookup.splice(0, needLookup.length, ...needLookup.filter((e) => keep.has(e)));

  // The email/phone the customer types on the Stripe hosted page live on the
  // Checkout Session (customer_details), not the PaymentIntent — look them up
  // for entries still missing contact details. Batched to bound latency; the
  // webhook stamps customer_* metadata on new orders so this shrinks over time.
  for (let i = 0; lookupContacts && i < needLookup.length; i += 8) {
    await Promise.all(
      needLookup.slice(i, i + 8).map(async (entry) => {
        try {
          const sessions = await stripe.checkout.sessions.list({ payment_intent: entry.id, limit: 1 });
          const cd = sessions.data[0]?.customer_details;
          if (cd) {
            if (!entry.email && cd.email) entry.email = cd.email;
            if (!entry.phone && cd.phone) entry.phone = cd.phone;
            if (entry.name === '—' && cd.name) entry.name = cd.name;
          }
          // Backfill once (2026-11-28): what was found is stamped on the
          // PaymentIntent (customer_* like the webhook writes for new orders),
          // and contact_checked stops the lookup on every later load even when
          // the session had nothing more to give.
          const md = { contact_checked: '1' };
          if (entry.email) md.customer_email = entry.email;
          if (entry.phone) md.customer_phone = entry.phone;
          if (entry.name && entry.name !== '—') md.customer_name = entry.name;
          await stripe.paymentIntents.update(entry.id, { metadata: md }).catch((e) => console.error('contact backfill failed', entry.id, e.message));
        } catch (err) {
          console.error('Session lookup failed for', entry.id, err.message);
        }
      })
    );
  }

  const stripeList = { count: payments.length, cap: STRIPE_LIST_CAP, days, pct: Math.round(payments.length / STRIPE_LIST_CAP * 100) };
  return { awaiting, dispatched: shown.dispatched, refunded: shown.refunded, bank, since: days, window: window || null, totals, stripeList };
}

// One push per threshold per month when the year's PaymentIntents near the
// feed's read cap. Fix when it fires: read the year month by month (each
// call has its own 1,000) or raise STRIPE_LIST_CAP — see CLAUDE.md.
async function stripeCapReminder(sl) {
  const level = sl.pct >= 95 ? 95 : 80;
  if (!(await markAlerted(`stripecap-${level}:${new Date().toISOString().slice(0, 7)}`))) return;
  await notifyAll({ title: `Stripe orders at ${sl.pct}% of the dashboard's read limit`,
    body: `${sl.count} of ${sl.cap} payments in the last year. Past the limit, older awaiting orders stop showing — the fix is to read Stripe month by month.`,
    url: '/dashboard#view=today', tag: 'stripecap' });
}

// 60-second per-instance cache of the JSON feed (2026-11-27): repeat opens
// reuse the last Stripe read. Any POST (dispatch, status, update-order,
// mark-paid, mark-returned, cancel…) clears it, so a change is never hidden.
const FEED_TTL_MS = 60_000;
const feedCache = new Map();
export function clearFeedCache() { feedCache.clear(); }
async function cachedFeed(days, window) {
  const k = `${days}:${window}`;
  const hit = feedCache.get(k);
  if (hit && Date.now() - hit.at < FEED_TTL_MS) return { ...hit.feed, cached: true };
  const feed = await buildFeed(days, { window });
  feedCache.set(k, { at: Date.now(), feed });
  return feed;
}

// Money in pounds (2026-11-27). Revenue is counted in GBP as it landed in the
// Stripe balance: for a euro order that is the charge's balance_transaction
// amount (converted at Stripe's rate on the day of payment); `fx` is that
// rate (£ per unit of the order currency) and also converts the order's
// shipping / discount / refunds. netGbp = paid − refunded (a partial refund
// reduces revenue by exactly the amount refunded). GBP orders: fx = 1.
export function moneyGbp(p) {
  const ch = p.latest_charge && typeof p.latest_charge === 'object' ? p.latest_charge : null;
  const bt = ch && ch.balance_transaction && typeof ch.balance_transaction === 'object' ? ch.balance_transaction : null;
  const paidMinor = Number(p.amount_received || p.amount || 0);
  let fx = 1;
  if (p.currency && p.currency !== 'gbp') {
    if (bt && bt.currency === 'gbp' && Number(ch.amount) > 0) fx = bt.amount / Number(ch.amount);
    else if (bt && bt.exchange_rate) fx = Number(bt.exchange_rate);
    else return { fx: null, amountGbp: null, refundedGbp: null, netGbp: null };   // not settled yet — £ unknown
  }
  const r2 = (n) => Math.round(n * 100) / 100;
  const refundedMinor = ch ? Number(ch.amount_refunded || 0) : 0;
  const amountGbp = r2(paidMinor / 100 * fx), refundedGbp = r2(refundedMinor / 100 * fx);
  return { fx: Math.round(fx * 1e6) / 1e6, amountGbp, refundedGbp, netGbp: r2(amountGbp - refundedGbp) };
}

// Refund state from the expanded latest charge: 'full' | 'partial' | null,
// the refunded amount, when (latest refund), and the received-back stamp
// that `mark-returned` writes (2026-11-27).
export function refundInfo(p) {
  const ch = p.latest_charge && typeof p.latest_charge === 'object' ? p.latest_charge : null;
  const refundedMinor = ch ? Number(ch.amount_refunded || 0) : 0;
  const paid = Number(p.amount_received || p.amount || 0);
  if (!refundedMinor) return { refunded: null, returnedAt: p.metadata?.returned_at || null };
  const times = ((ch.refunds && ch.refunds.data) || []).map((r) => r.created).filter(Boolean);
  return {
    refunded: refundedMinor >= paid ? 'full' : 'partial',
    refundedAmount: (refundedMinor / 100).toFixed(2),
    refundedAt: times.length ? new Date(Math.max(...times) * 1000).toISOString() : null,
    returnedAt: p.metadata?.returned_at || null,
  };
}

// ─── Handler ─────────────────────────────────────────────────────────────────

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-PL, X-Invoice, X-Doc-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  // Hosted dashboard: pages (view=app|login|sw|manifest) and sign-in/out come
  // before the gate — each view checks the session itself.
  if (req.method === 'GET' && req.query.view) return serveView(req, res, String(req.query.view));
  if (req.method === 'POST' && (req.body?.action === 'login' || req.body?.action === 'logout')) {
    return handleLogin(req, res);
  }

  // One gate: session cookie (hosted dashboard) or the legacy ?key= (old
  // file:// dashboard, scripts) — lib/auth.js authorize().
  const auth = authorize(req);
  if (!auth.ok) {
    if (auth.status === 403 && !process.env.proton_export_key) {
      return res.status(500).json({ error: 'EXPORT_KEY_MISSING: set proton_export_key in the environment' });
    }
    return res.status(auth.status).json({ error: auth.error });
  }

  // The Mac key (scripts/mac/) may only list/download backups and upload
  // invoices — nothing else on this endpoint (2026-11-27).
  if (auth.via === 'mac') {
    const allowed = (req.method === 'GET' && (req.query.action === 'backups' || (req.query.action === 'backup' && req.query.download === '1')))
      || (req.method === 'POST' && req.query.action === 'invoice-upload');
    if (!allowed) return res.status(403).json({ error: 'Not allowed with the Mac key' });
  }

  if (req.method === 'POST') {
    clearFeedCache();
    // ── Invoice from the Mac folder watch (2026-11-27) ──────────────────
    // POST ?action=invoice-upload, body = the PDF, X-Invoice = JSON
    // {no, total, date, client, billTo}. One clear deal (by club name) →
    // attached + invoice no / amount / sent date, unpaid; otherwise kept in
    // meta.unmatchedInvoices for "Invoices to link" on Today. Re-sending the
    // same number changes nothing.
    if (req.query.action === 'invoice-upload') {
      if (auth.via !== 'mac' && auth.via !== 'session') return res.status(403).json({ error: 'Not allowed' });
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      let info;
      try { info = JSON.parse(String(req.headers['x-invoice'] || '{}')); } catch { return res.status(400).json({ error: 'Bad X-Invoice header' }); }
      const no = String(info.no || '').padStart(5, '0');
      if (!/^\d{5}$/.test(no)) return res.status(400).json({ error: 'Invoice number must be 5 digits' });
      const total = Number(info.total);
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(info.date || '')) ? info.date : new Date().toISOString().slice(0, 10);
      const body = Buffer.isBuffer(req.body) ? req.body : null;
      if (!body || body.slice(0, 4).toString() !== '%PDF') return res.status(400).json({ error: 'Body must be the invoice PDF' });
      try {
        const doc = await stateSnapshot();
        const orders = doc.sections?.orders?.data || [];
        const already = orders.find((o) => o && o.invoiceNo === no) || (doc.meta?.unmatchedInvoices || []).find((v) => v.no === no);
        if (already) return res.status(200).json({ ok: true, duplicate: true, no, order: already.id || null });
        const found = invoiceDeal(orders, [info.client, info.billTo]);
        const conflict = invoiceConflict(found, no);
        const deal = conflict ? null : found;   // club-shop / already-invoiced deals go to Today to confirm
        const up = await uploadDoc({ orderId: deal ? deal.id : 'unmatched-invoices', name: `Invoice_${no}.pdf`, type: 'application/pdf', body });
        if (up.error) return res.status(up.status || 400).json({ error: up.error });
        const docEntry = { label: `Invoice ${no}`, link: `/api/admin?action=doc&path=${encodeURIComponent(up.path)}`,
          blob: { path: up.path, size: up.size, type: up.type, name: up.name, at: new Date().toISOString(), by: auth.user.u } };
        if (deal) {
          const r = await patchOrder(deal.id, (o) => applyInvoice(o, { no, total: Number.isFinite(total) ? total : null, date, doc: docEntry }), { user: auth.user.u });
          if (r.error) return res.status(r.status || 500).json({ error: r.error });
          return res.status(200).json({ ok: true, no, matched: true, order: deal.id, club: deal.club });
        }
        await patchStateMeta((meta) => {
          meta.unmatchedInvoices = (meta.unmatchedInvoices || []).filter((v) => v.no !== no);
          meta.unmatchedInvoices.push({ no, total: Number.isFinite(total) ? total : null, date, client: String(info.client || info.billTo || '').slice(0, 80), doc: docEntry,
            ...(found ? { suggest: found.id, reason: `${found.club} — ${conflict}` } : {}) });
        });
        return res.status(200).json({ ok: true, no, matched: false, ...(conflict ? { held: conflict } : {}) });
      } catch (err) { console.error('invoice upload failed', err?.message); return res.status(500).json({ error: 'Invoice upload failed' }); }
    }
    // {action:'invoice-link', no, order} — Today's "choose the deal" for an
    // unmatched invoice: attach it to that deal and clear it from the list.
    if (req.body?.action === 'invoice-link') {
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      const no = String(req.body.no || '');
      try {
        const doc = await stateSnapshot();
        const v = (doc.meta?.unmatchedInvoices || []).find((x) => x.no === no);
        if (!v) return res.status(404).json({ error: 'That invoice is no longer waiting' });
        const r = await patchOrder(String(req.body.order || ''), (o) => applyInvoice(o, { no, total: v.total, date: v.date, doc: v.doc }), { user: auth.user.u });
        if (r.error) return res.status(r.status || 500).json({ error: r.error });
        await patchStateMeta((meta) => { meta.unmatchedInvoices = (meta.unmatchedInvoices || []).filter((x) => x.no !== no); });
        return res.status(200).json({ ok: true, no, order: r.order.id });
      } catch (err) { console.error('invoice link failed', err?.message); return res.status(500).json({ error: 'Could not link the invoice' }); }
    }
    // ── Document upload (raw body ≤ 4 MB; lib/docs.js) ───────────────────
    // POST ?action=doc-upload&order=<id>&name=<file>, X-Doc-Type = the
    // file's MIME type, body = the file bytes (application/octet-stream).
    if (req.query.action === 'doc-upload') {
      if (auth.via !== 'session') return res.status(403).json({ error: 'Sign in to upload' });
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      // Body is sent as application/octet-stream (Vercel hands that over as a
      // Buffer); the real MIME type rides in X-Doc-Type.
      const type = String(req.headers['x-doc-type'] || '').split(';')[0].trim().toLowerCase();
      const body = Buffer.isBuffer(req.body) ? req.body : (typeof req.body === 'string' ? Buffer.from(req.body, 'binary') : null);
      try {
        const r = await uploadDoc({ orderId: req.query.order, name: req.query.name, type, body });
        if (r.error) return res.status(r.status || 400).json({ error: r.error });
        return res.status(200).json(r);
      } catch (err) {
        console.error('doc upload failed', err?.message);
        return res.status(500).json({ error: 'Upload failed — try again' });
      }
    }
    // ── Notifications (lib/push.js) ───────────────────────────────────────
    if (['push-subscribe', 'push-unsubscribe', 'push-test'].includes(req.body?.action)) {
      if (auth.via !== 'session') return res.status(403).json({ error: 'Sign in first' });
      if (!vapidConfigured() || !isStoreConfigured()) return res.status(503).json({ error: 'Notifications are not set up on the server yet (VAPID keys)' });
      try {
        if (req.body.action === 'push-subscribe') {
          const r = await pushSubscribe(req.body.subscription, { u: auth.user.u, ua: req.headers['user-agent'] });
          if (r.error) return res.status(r.status || 400).json({ error: r.error });
          return res.status(200).json(r);
        }
        if (req.body.action === 'push-unsubscribe') return res.status(200).json(await pushUnsubscribe(String(req.body.endpoint || ''), { u: auth.user.u }));
        const r = await notifyAll({ title: 'Proton notifications are on', body: 'New orders and the morning Today digest will appear here.', url: '/dashboard#view=today', tag: 'test' }, { u: auth.user.u });
        return res.status(200).json({ ok: true, ...r });
      } catch (err) { console.error('push action failed', err?.message); return res.status(500).json({ error: 'Notification setup failed' }); }
    }
    if (req.body?.action === 'doc-delete') {
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      try {
        const r = await trashDoc(String(req.body.path || ''));
        if (r.error) return res.status(r.status || 400).json({ error: r.error });
        return res.status(200).json(r);
      } catch (err) { console.error('doc delete failed', err?.message); return res.status(500).json({ error: 'Delete failed' }); }
    }
    // ── Dashboard state ───────────────────────────────────────────────────
    // {action:'state-save', section, baseVersion, data, force?} — one section
    // of the dashboard's own records (lib/dashboard-store.js). 409 + the
    // current section when baseVersion is stale; the client merges and retries.
    if (req.body?.action === 'state-save') {
      // {changes:[{section, baseVersion, data}], history?, snapshot?} — one
      // batched write of the dashboard's own records (lib/dashboard-store.js).
      // The v1 single-section shape {section, baseVersion, data} still works.
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      const b = req.body;
      const changes = Array.isArray(b.changes) ? b.changes : (b.section ? [{ section: b.section, baseVersion: b.baseVersion, data: b.data }] : []);
      try {
        const r = await saveSections(changes, { user: auth.user.u, history: b.history, force: b.force === true, snapshot: b.snapshot === true });
        if (r.conflict) return res.status(409).json({ ok: false, conflict: true, current: r.current, stale: r.stale });
        if (r.error) return res.status(r.status || 400).json({ error: r.error });
        const counts = {};
        for (const c of changes) counts[c.section] = countOf(c.data);
        const snap = r.snapshot || null;   // taken inside the same save (lib/dashboard-store.js)
        return res.status(200).json({ ok: true, rev: r.rev, versions: r.versions, updatedAt: r.updatedAt, counts, snapshot: snap });
      } catch (err) {
        console.error('state-save failed', err?.message);
        return res.status(500).json({ error: 'Could not save — try again' });
      }
    }
    if (req.body?.action === 'snapshot') {
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      try { return res.status(200).json({ ok: true, ...(await storeSnapshot()) }); }
      catch (err) { console.error('snapshot failed', err?.message); return res.status(500).json({ error: 'Snapshot failed' }); }
    }
    if (req.body?.action === 'restore') {
      if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
      try {
        const r = await storeRestore(String(req.body.path || ''), { sections: req.body.sections, user: auth.user.u });
        if (r.error) return res.status(r.status || 400).json({ error: r.error });
        return res.status(200).json(r);
      } catch (err) { console.error('restore failed', err?.message); return res.status(500).json({ error: 'Restore failed' }); }
    }

    // ── Stock movement ────────────────────────────────────────────────────
    // {action:'stock-move', movements:[{handle,size,qty}], reason, source} —
    // signed deltas (negative = stock out) against inventory/stock.csv in the
    // website repo, committed via lib/stock.js (quantity-only invariant,
    // conflict retry). One commit → the site redeploys with fresh stock.
    if (req.body?.action === 'stock-move') {
      const { movements, reason, source } = req.body;
      if (!Array.isArray(movements) || !movements.length || movements.length > 500) {
        return res.status(400).json({ error: 'movements must be a non-empty array (max 500)' });
      }
      const label = String(reason || 'manual adjustment').slice(0, 80);
      const src = String(source || 'dashboard').slice(0, 60);
      try {
        const result = await applyAndCommit(movements, `stock: ${label} [${src}]`);
        return res.status(200).json({ ok: true, ...result });
      } catch (err) {
        console.error('stock-move failed:', err);
        return res.status(502).json({ error: `Stock update failed: ${err.message}` });
      }
    }

    // ── Refund received back ──────────────────────────────────────────────
    // {action:'mark-returned', pi} — the refunded kit has come back: stamps
    // returned_at on the PaymentIntent (409 if already stamped, so stock is
    // never put back twice) and puts its line items back into stock.csv
    // (club kit has no stock rows and is skipped by applyAndCommit).
    if (req.body?.action === 'mark-returned') {
      const pi = String(req.body.pi || '');
      if (!/^pi_[A-Za-z0-9]+$/.test(pi)) return res.status(400).json({ error: 'Missing or invalid pi' });
      let p;
      try { p = await stripe.paymentIntents.retrieve(pi); }
      catch { return res.status(404).json({ error: 'Order not found' }); }
      if (p.metadata?.returned_at) return res.status(409).json({ error: 'Already marked as received back', returnedAt: p.metadata.returned_at });
      const movements = parseLineItems(p.metadata || {})
        .filter((l) => l.handle && l.size && Number(l.qty) > 0)
        .map((l) => ({ handle: l.handle, size: l.size, qty: Number(l.qty) }));
      const returnedAt = new Date().toISOString();
      await stripe.paymentIntents.update(pi, { metadata: { returned_at: returnedAt } });
      let stock = null;
      if (movements.length) {
        try { stock = await applyAndCommit(movements, `stock: returned #${orderNumber(pi)} [return]`); }
        catch (err) { console.error('return restock failed:', err); stock = { error: String(err.message || err).slice(0, 200) }; }
      }
      return res.status(200).json({ ok: true, returnedAt, movements, stock });
    }

    // ── Club-wide production notification ─────────────────────────────────
    // {action:'production', club} — emails every succeeded order of that club
    // that hasn't been production-notified or dispatched yet. Idempotent:
    // notified orders are stamped and skipped on re-runs.
    if (req.body?.action === 'production') {
      const clubName = (req.body.club || '').trim();
      if (!clubName) {
        return res.status(400).json({ error: 'Missing club name' });
      }
      let payments;
      try {
        const sinceTs = Math.floor(Date.now() / 1000) - 365 * 86400;
        payments = await stripe.paymentIntents
          .list({ created: { gte: sinceTs }, limit: 100 })
          .autoPagingToArray({ limit: 1000 });
      } catch (err) {
        console.error('Stripe list error:', err);
        return res.status(502).json({ error: 'Failed to read orders from Stripe' });
      }
      const targets = payments.filter(
        (p) =>
          p.status === 'succeeded' &&
          (p.metadata?.club || '') === clubName &&
          !p.metadata?.production_notified_at &&
          !p.metadata?.dispatched_at
      );
      let sent = 0;
      let failed = 0;
      for (const p of targets) {
        const order = await buildOrder(p);
        const r = await sendOrderInProduction(order);
        if (!r.ok) {
          console.error('Production email failed for', p.id, r);
          failed++;
          continue;
        }
        try {
          await stripe.paymentIntents.update(p.id, {
            metadata: { production_notified_at: new Date().toISOString() },
          });
        } catch (err) {
          console.error('Failed to stamp production metadata on', p.id, err.message);
        }
        sent++;
      }
      // Bank-transfer orders of the club: PAID ones only — an unpaid order is
      // not in the run yet (it is cancelled or ticked first).
      let bankTargets = [];
      if (isStoreConfigured()) {
        try {
          bankTargets = (await listBankOrders()).filter(
            (r) => (r.club || '') === clubName && r.paidAt && !r.cancelledAt && !r.productionAt && !r.dispatchedAt
          );
        } catch (err) {
          console.error('production: bank orders unavailable:', err.message);
        }
      }
      for (const rec of bankTargets) {
        const r = await sendOrderInProduction(bankEmailOrder(rec));
        if (!r.ok) {
          console.error('Production email failed for', rec.id, r);
          failed++;
          continue;
        }
        try {
          await updateBankOrder(rec.id, { productionAt: new Date().toISOString() });
        } catch (err) {
          console.error('Failed to stamp production on', rec.id, err.message);
        }
        sent++;
      }
      return res.status(200).json({ ok: true, sent, failed, matched: targets.length + bankTargets.length });
    }

    // ── Manual status move ────────────────────────────────────────────────
    // {action:'status', pi, status:'processing'|'dispatched'|'delivered'} —
    // silently re-buckets a Stripe order between the dashboard's sub-tabs by
    // rewriting metadata. Sends NO emails; the dispatch button remains the
    // only email-sending path. Setting a metadata key to '' deletes it.
    if (req.body?.action === 'status') {
      const { pi: movePi, status } = req.body;
      if (!movePi || !['processing', 'dispatched', 'delivered'].includes(status)) {
        return res.status(400).json({ error: 'Need pi and a valid status' });
      }
      const now = new Date().toISOString();
      if (isBankOrderId(movePi)) {
        let moved;
        try {
          moved = await updateBankOrder(movePi, (rec) =>
            status === 'processing'
              ? { dispatchedAt: null, tracking: null, deliveredAt: null }
              : status === 'dispatched'
                ? { dispatchedAt: rec.dispatchedAt || now, deliveredAt: null }
                : { dispatchedAt: rec.dispatchedAt || now, deliveredAt: now }
          );
        } catch (err) {
          console.error('Status move failed for', movePi, err.message);
          return res.status(502).json({ error: 'Order store update failed' });
        }
        if (!moved) return res.status(404).json({ error: 'Order not found' });
        return res.status(200).json({ ok: true, status });
      }
      let payment;
      try {
        payment = await stripe.paymentIntents.retrieve(movePi);
      } catch {
        return res.status(404).json({ error: 'Order not found in Stripe' });
      }
      const meta =
        status === 'processing'
          ? { dispatched_at: '', tracking: '', delivered_at: '' }
          : status === 'dispatched'
            ? { dispatched_at: payment.metadata?.dispatched_at || now, delivered_at: '' }
            : { dispatched_at: payment.metadata?.dispatched_at || now, delivered_at: now };
      try {
        await stripe.paymentIntents.update(movePi, { metadata: meta });
      } catch (err) {
        console.error('Status move failed for', movePi, err.message);
        return res.status(502).json({ error: 'Stripe metadata update failed' });
      }
      return res.status(200).json({ ok: true, status });
    }

    // ── Manual-order emails ───────────────────────────────────────────────
    // {action:'send', kind, order, tracking?} — sends a lifecycle email for an
    // order that doesn't exist in Stripe (added manually on the dashboard,
    // e.g. paid by bank transfer or at a special price). The dashboard owns
    // the order record and its state; this endpoint only renders and sends.
    if (req.body?.action === 'send') {
      const { kind, order, tracking: manualTracking } = req.body;
      if (!['confirmation', 'production', 'dispatch', 'sample', 'rider-kit', 'bank-received'].includes(kind)) {
        return res.status(400).json({ error: 'Unknown email kind' });
      }
      // {action:'send', kind:'bank-received', id} — re-send a bank-transfer
      // order's payment-details email (the record is the source, not the body).
      if (kind === 'bank-received') {
        const rec = await getBankOrder(req.body.id).catch(() => null);
        if (!rec) return res.status(404).json({ error: 'Order not found' });
        if (!bankDetails()) return res.status(503).json({ error: 'Bank details are not configured on the backend' });
        const r = await sendBankTransferReceived(bankEmailOrder(rec));
        if (!r.ok) return res.status(502).json({ error: `Email failed: ${r.error || r.skipped}` });
        try {
          await updateBankOrder(rec.id, { emails: { ...(rec.emails || {}), received: 'ok', resentAt: new Date().toISOString() } });
        } catch (err) {
          console.error('bank-received resend stamp failed for', rec.id, err.message);
        }
        return res.status(200).json({ ok: true });
      }
      if (!order || !order.email || !order.name) {
        return res.status(400).json({ error: 'Order needs at least a name and an email' });
      }
      const o = {
        id: order.id || 'manual',
        ref: order.ref || (order.club ? `${order.club} (manual)` : 'Manual order'),
        amount: order.amount || '0.00',
        currency: 'GBP',
        email: order.email,
        name: order.name,
        phone: order.phone || 'N/A',
        club: order.club || 'N/A',
        product: order.product || 'your order',
        lineItems: Array.isArray(order.lineItems) ? order.lineItems : [],
        shipping: order.shipping || null,
        shippingMethod: shippingMethodOf(order.shippingMethod) || 'standard',
        date: order.date || new Date().toISOString(),
      };
      let result;
      if (kind === 'confirmation') {
        result = await sendOrderConfirmation(o);
      } else if (kind === 'production') {
        result = await sendOrderInProduction(o);
      } else if (kind === 'rider-kit') {
        // R&D rider / ambassador kit: dispatch note only, no thank-you / review.
        const trackingNumber = (manualTracking || '').trim() || null;
        const dispatch = trackingNumber
          ? { trackingNumber, trackingUrl: `https://www.evri.com/track/parcel/${encodeURIComponent(trackingNumber)}` }
          : {};
        result = await sendRiderKitDispatched(o, dispatch);
      } else if (kind === 'sample') {
        // Samples flow: a dispatch note only — the template shows no prices,
        // and unlike 'dispatch' no thank-you or review follow-up is scheduled.
        const trackingNumber = (manualTracking || '').trim() || null;
        const dispatch = trackingNumber
          ? { trackingNumber, trackingUrl: `https://www.evri.com/track/parcel/${encodeURIComponent(trackingNumber)}` }
          : {};
        result = await sendSampleDispatched(o, dispatch);
      } else {
        const trackingNumber = (manualTracking || '').trim() || null;
        const dispatch = trackingNumber
          ? { trackingNumber, trackingUrl: `https://www.evri.com/track/parcel/${encodeURIComponent(trackingNumber)}` }
          : {};
        result = await sendOrderDispatched(o, dispatch);
        if (result.ok) {
          const scheduledAt = new Date(Date.now() + THANK_YOU_DELAY_DAYS * 86400000).toISOString();
          const thankYou = await sendOrderDelivered(o, { scheduledAt });
          if (!thankYou.ok) console.error('Thank-you scheduling failed for manual order', o.ref, thankYou);
          const reviewAt = new Date(Date.now() + REVIEW_DELAY_DAYS * 86400000).toISOString();
          const review = await sendReviewRequest(o, { scheduledAt: reviewAt });
          if (!review.ok) console.error('Review request scheduling failed for manual order', o.ref, review);
        }
      }
      if (!result.ok) {
        return res.status(502).json({ error: `Email failed: ${result.error || result.skipped}` });
      }
      return res.status(200).json({ ok: true });
    }

    // ── Bank-transfer: payment received tick ──────────────────────────────
    // {action:'mark-paid', id, paid:true|false} — Elijah ticks the order on
    // the dashboard when the transfer shows on the statement; the first tick
    // emails the customer "Payment received". Un-ticking (a mistake) clears
    // the stamp and sends nothing; a later re-tick does not email again.
    if (req.body?.action === 'mark-paid') {
      const { id, paid } = req.body;
      if (!isBankOrderId(id) || typeof paid !== 'boolean') {
        return res.status(400).json({ error: 'Need a bank-transfer order id and paid:true|false' });
      }
      const rec = await getBankOrder(id).catch(() => null);
      if (!rec) return res.status(404).json({ error: 'Order not found' });
      if (rec.cancelledAt) return res.status(400).json({ error: 'This order was cancelled' });
      const now = new Date().toISOString();
      let emailed = false;
      let next;
      try {
        if (paid) {
          let paidEmailAt = rec.paidEmailAt || null;
          if (!paidEmailAt) {
            const r = await sendBankTransferPaid(bankEmailOrder({ ...rec, paidAt: rec.paidAt || now }));
            if (r.ok) { paidEmailAt = now; emailed = true; }
            else console.error('Payment-received email failed for', rec.id, r);
          }
          next = await updateBankOrder(id, { paidAt: rec.paidAt || now, paidEmailAt });
        } else {
          next = await updateBankOrder(id, { paidAt: null });
        }
      } catch (err) {
        console.error('mark-paid failed for', id, err.message);
        return res.status(502).json({ error: `Order store update failed: ${err.message}` });
      }
      return res.status(200).json({ ok: true, paid: !!next.paidAt, paidAt: next.paidAt || null, emailed });
    }

    // ── Bank-transfer: cancel an unpaid order ─────────────────────────────
    // {action:'cancel-order', id} — a no-show after the pay-by date. The
    // record keeps its history (cancelledAt) but leaves the feed; no email.
    if (req.body?.action === 'cancel-order') {
      const { id } = req.body;
      if (!isBankOrderId(id)) return res.status(400).json({ error: 'Need a bank-transfer order id' });
      const rec = await getBankOrder(id).catch(() => null);
      if (!rec) return res.status(404).json({ error: 'Order not found' });
      if (rec.paidAt) return res.status(400).json({ error: 'This order is marked paid — un-tick it first if that was a mistake' });
      if (rec.dispatchedAt) return res.status(400).json({ error: 'This order has been dispatched' });
      try {
        await updateBankOrder(id, { cancelledAt: new Date().toISOString() });
      } catch (err) {
        return res.status(502).json({ error: `Order store update failed: ${err.message}` });
      }
      return res.status(200).json({ ok: true });
    }

    // ── Order edit: sizes and/or delivery address ─────────────────────────
    // {action:'update-order', pi, items?, shipping?}
    //   items:    [{handle, size, qty}] — the COMPLETE new line list. It is
    //             re-encoded wholesale via lib/order-items.js over blankItems()
    //             (every chunk key cleared first, so a shorter list leaves no
    //             stale items_N tail) and metadata.product is refreshed from it.
    //   shipping: {name, address:{line1, line2?, city?, state?, postal_code,
    //             country}} — stored as the ship_* metadata override (Stripe
    //             locks `shipping` once a payment has succeeded); the phone on
    //             file is untouched.
    // Used by the dashboard's "Edit sizes / address" on club-shop orders (a
    // member picked the wrong size, or has moved). Succeeded orders only.
    // Sends NO emails and never touches the amount — the customer keeps what
    // they paid; only the record that the factory size sheet, dispatch email
    // and Evri export read from changes. Stock is not re-synced (club kit has
    // no stock rows, and stock-sync.js has normally tallied the order already).
    if (req.body?.action === 'update-order') {
      const { pi: editPi, items, shipping } = req.body;
      if (!editPi || typeof editPi !== 'string') {
        return res.status(400).json({ error: 'Missing payment id' });
      }
      if (items === undefined && shipping === undefined) {
        return res.status(400).json({ error: 'Nothing to update — send items and/or shipping' });
      }
      if (isBankOrderId(editPi)) {
        // Bank-transfer record: same validation, patch the record in place.
        // The amount stays what the customer was asked to pay (as for Stripe).
        const rec = await getBankOrder(editPi).catch(() => null);
        if (!rec) return res.status(404).json({ error: 'Order not found' });
        const patch = {};
        if (items !== undefined) {
          const parsed = normaliseEditLines(items);
          if (parsed.error) return res.status(400).json({ error: parsed.error });
          patch.lines = repriceBankLines(parsed.lines, rec);
        }
        if (shipping !== undefined) {
          const parsed = normaliseEditShipping(shipping);
          if (parsed.error) return res.status(400).json({ error: parsed.error });
          patch.shipping = { ...parsed.shipping, phone: rec.shipping?.phone || rec.phone || null };
        }
        let next;
        try {
          next = await updateBankOrder(editPi, patch);
        } catch (err) {
          console.error('update-order failed for', editPi, err.message);
          return res.status(502).json({ error: `Order store update failed: ${err.message}` });
        }
        return res.status(200).json({ ok: true, ...bankFeedPatch(next) });
      }
      let payment;
      try {
        payment = await stripe.paymentIntents.retrieve(editPi);
      } catch {
        return res.status(404).json({ error: 'Order not found in Stripe' });
      }
      if (payment.status !== 'succeeded') {
        return res.status(400).json({ error: 'Payment is not succeeded — cannot edit' });
      }
      const update = {};
      if (items !== undefined) {
        const parsed = normaliseEditLines(items);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        let encoded;
        try {
          encoded = encodeItems(parsed.lines);
        } catch (err) {
          return res.status(400).json({ error: err.message });
        }
        update.metadata = { ...blankItems(), ...encoded, product: summariseItems(parsed.lines) };
      }
      if (shipping !== undefined) {
        const parsed = normaliseEditShipping(shipping);
        if (parsed.error) return res.status(400).json({ error: parsed.error });
        update.metadata = { ...(update.metadata || {}), ...shippingOverrideMetadata(parsed.shipping) };
      }
      let updated;
      try {
        updated = await stripe.paymentIntents.update(editPi, update);
      } catch (err) {
        console.error('update-order failed for', editPi, err.message);
        return res.status(502).json({ error: `Stripe update failed: ${err.message}` });
      }
      // Echo the fields the feed derives from what was just written, so the
      // dashboard can patch its cached row without a full reload.
      const newItems = parseLineItems(updated.metadata);
      return res.status(200).json({
        ok: true,
        items: newItems.length ? summariseItems(newItems, Infinity) : updated.metadata?.product || '—',
        lineItems: feedLineItems(newItems, updated.metadata, updated.currency),
        ...feedAddress(updated),
      });
    }

    // Any other action is a dashboard/backend version mismatch — refuse it
    // rather than fall through to the dispatch path below.
    if (req.body?.action) {
      return res.status(400).json({ error: `Unknown action "${String(req.body.action).slice(0, 40)}"` });
    }

    // ── Single-order dispatch ─────────────────────────────────────────────
    const { pi, tracking, service } = req.body || {};
    if (!pi || typeof pi !== 'string') {
      return res.status(400).json({ error: 'Missing payment id' });
    }

    if (isBankOrderId(pi)) {
      // Bank-transfer order: dispatch only once the transfer has been ticked
      // as received; otherwise identical — same emails, same stamps.
      const rec = await getBankOrder(pi).catch(() => null);
      if (!rec) return res.status(404).json({ error: 'Order not found' });
      if (rec.cancelledAt) return res.status(400).json({ error: 'This order was cancelled' });
      if (!rec.paidAt) return res.status(400).json({ error: 'Payment not received — tick "Payment received" first' });
      if (rec.dispatchedAt) return res.status(409).json({ error: `Already dispatched on ${rec.dispatchedAt.slice(0, 10)}` });
      const order = bankEmailOrder(rec);
      const serviceOverride = shippingMethodOf(service);
      if (serviceOverride) order.shippingMethod = serviceOverride;
      const trackingNumber = (tracking || '').trim() || null;
      const dispatch = trackingNumber
        ? { trackingNumber, trackingUrl: `https://www.evri.com/track/parcel/${encodeURIComponent(trackingNumber)}` }
        : {};
      const r = await dispatchEmails(order, dispatch);
      if (!r.sent.ok) return res.status(502).json({ error: `Dispatch email failed: ${r.sent.error || r.sent.skipped}` });
      try {
        await updateBankOrder(pi, {
          dispatchedAt: new Date().toISOString(),
          tracking: trackingNumber,
          ...(serviceOverride ? { shippingMethod: serviceOverride } : {}),
          thankYouScheduled: r.thankYou?.ok ? r.scheduledAt : 'FAILED',
          reviewScheduled: r.review?.ok ? r.reviewAt : 'FAILED',
        });
      } catch (err) {
        console.error('Failed to stamp dispatch on', pi, err.message);
        return res.status(502).json({ error: 'Emails sent but the order store update failed — do not re-send' });
      }
      return res.status(200).json({ ok: true, thankYouScheduled: !!r.thankYou?.ok });
    }

    let payment;
    try {
      payment = await stripe.paymentIntents.retrieve(pi);
    } catch {
      return res.status(404).json({ error: 'Order not found in Stripe' });
    }
    if (payment.status !== 'succeeded') {
      return res.status(400).json({ error: 'Payment is not succeeded — cannot dispatch' });
    }
    if (payment.metadata?.dispatched_at) {
      return res.status(409).json({ error: `Already dispatched on ${payment.metadata.dispatched_at.slice(0, 10)}` });
    }

    const order = await buildOrder(payment);
    // The dashboard may override the service chosen at checkout (e.g. a
    // Standard order sent Next Day). The dispatch email wording follows it, and
    // it's stamped below so the JSON feed and the Evri export agree.
    const serviceOverride = shippingMethodOf(service);
    if (serviceOverride) order.shippingMethod = serviceOverride;
    const trackingNumber = (tracking || '').trim() || null;
    const dispatch = trackingNumber
      ? { trackingNumber, trackingUrl: `https://www.evri.com/track/parcel/${encodeURIComponent(trackingNumber)}` }
      : {};

    const { sent, thankYou, review, scheduledAt, reviewAt } = await dispatchEmails(order, dispatch);
    if (!sent.ok) {
      return res.status(502).json({ error: `Dispatch email failed: ${sent.error || sent.skipped}` });
    }

    try {
      await stripe.paymentIntents.update(payment.id, {
        metadata: {
          dispatched_at: new Date().toISOString(),
          tracking: trackingNumber || '',
          ...(serviceOverride ? { shipping_method: serviceOverride } : {}),
          thank_you_scheduled: thankYou.ok ? scheduledAt : 'FAILED',
          review_scheduled: review.ok ? reviewAt : 'FAILED',
        },
      });
    } catch (err) {
      console.error('Failed to stamp dispatch metadata on', payment.id, err.message);
      return res.status(502).json({ error: 'Emails sent but Stripe metadata update failed — do not re-send' });
    }

    return res.status(200).json({ ok: true, thankYouScheduled: thankYou.ok });
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // ── Current stock levels ──────────────────────────────────────────────
  // ?action=stock — reads inventory/stock.csv straight from GitHub (the repo
  // is private, so the dashboard can't fetch it directly).
  if (req.query.action === 'stock') {
    try {
      const { rows, sha } = await readStock();
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ ok: true, rows, sha, fetchedAt: new Date().toISOString() });
    } catch (err) {
      console.error('stock read failed:', err);
      return res.status(502).json({ error: `Stock read failed: ${err.message}` });
    }
  }

  // ── Club-shop access details ──────────────────────────────────────────
  // ?action=clubs — handle / name / password / url per club shop, read from
  // data/clubs.ts in the website repo (lib/clubs.js). The dashboard's order
  // editor shows the password next to the "Web shop club" field.
  // ── Dashboard state (all sections in one read) ─────────────────────────
  if (req.query.action === 'state') {
    res.setHeader('Cache-Control', 'no-store');
    if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
    try {
      const { rev, sections } = await readAll();
      return res.status(200).json({ ok: true, user: auth.user, rev, sections, at: new Date().toISOString() });
    } catch (err) {
      console.error('state read failed', err?.message);
      return res.status(500).json({ error: 'Could not load dashboard data' });
    }
  }
  // ── Uploaded document (session only; streamed, never a blob URL) ─────────
  if (req.query.action === 'doc') {
    if (auth.via !== 'session') return res.status(403).json({ error: 'Sign in to open documents' });
    try {
      const d = await openDoc(String(req.query.path || ''));
      if (!d) return res.status(404).json({ error: 'Document not found' });
      privatePageHeaders(res);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Content-Type', d.type);
      res.setHeader('Content-Disposition', `${req.query.download === '1' ? 'attachment' : 'inline'}; filename="${d.name.replace(/"/g, '')}"`);
      res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox");
      res.statusCode = 200;
      return Readable.fromWeb(d.stream).pipe(res);
    } catch (err) {
      console.error('doc open failed', err?.message);
      return res.status(500).json({ error: 'Could not open the document' });
    }
  }
  if (req.query.action === 'push-key') {
    res.setHeader('Cache-Control', 'no-store');
    const configured = vapidConfigured() && isStoreConfigured();
    let devices = 0;
    if (configured) { try { devices = await deviceCount(auth.user.u); } catch { /* shown as 0 */ } }
    return res.status(200).json({ ok: true, configured, key: configured ? vapidPublicKey() : '', devices });
  }
  if (['usage', 'backups', 'backup', 'history'].includes(req.query.action)) {
    res.setHeader('Cache-Control', 'no-store');
    if (!isStoreConfigured()) return res.status(503).json({ error: 'Blob store not configured' });
    try {
      if (req.query.action === 'usage') { const u = await storeUsage(); return res.status(200).json({ ok: true, ...u, level: usageLevel(u) }); }
      if (req.query.action === 'backups') return res.status(200).json({ ok: true, backups: await listBackups() });
      if (req.query.action === 'backup') {
        if (req.query.download === '1') {
          const text = await readBackupText(String(req.query.path || ''));
          if (!text) return res.status(404).json({ error: 'Backup not found' });
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.setHeader('Cache-Control', 'no-store');
          return res.status(200).send(text);
        }
        const doc = await readBackup(String(req.query.path || ''));
        if (!doc) return res.status(404).json({ error: 'Backup not found' });
        return res.status(200).json({ ok: true, path: req.query.path, rev: doc.rev || 0, counts: countsOf(doc) });
      }
      return res.status(200).json({ ok: true, entries: await historyFor({ id: req.query.id, section: req.query.section, limit: req.query.limit }) });
    } catch (err) {
      console.error(req.query.action, 'failed', err?.message);
      return res.status(500).json({ error: 'Could not load' });
    }
  }
  if (req.query.action === 'whoami') {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ ok: true, user: auth.user, via: auth.via });
  }

  if (req.query.action === 'clubs') {
    try {
      const { clubs, sha, gateUrl } = await readClubs();
      res.setHeader('Cache-Control', 'no-store');
      return res.status(200).json({ ok: true, clubs, gateUrl, sha, fetchedAt: new Date().toISOString() });
    } catch (err) {
      console.error('clubs read failed:', err);
      return res.status(502).json({ error: `Clubs read failed: ${err.message}` });
    }
  }

  const days = /^\d+$/.test(req.query.since || '') ? Number(req.query.since) : 60;
  const window = Math.min(Math.max(parseInt(req.query.window, 10) || 0, 0), days);
  let feed;
  try { feed = req.query.format === 'json' ? await cachedFeed(days, window) : await buildFeed(days); }
  catch (err) { return res.status(err.status || 500).json({ error: err.message }); }
  const { awaiting, dispatched, refunded, bank, totals, stripeList } = feed;

  res.setHeader('Cache-Control', 'no-store');
  if (req.query.format === 'json') {
    if (stripeList && days >= 365 && stripeList.pct >= 80 && isStoreConfigured()) await stripeCapReminder(stripeList).catch((e) => console.error('stripe cap reminder', e?.message));
    return res.status(200).json({ awaiting, dispatched, refunded, since: days, window: window || null, totals, stripeList, cached: !!feed.cached, capabilities: ADMIN_CAPABILITIES, bank });
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  // The legacy HTML admin page is for the shared key only — a session-cookie
  // request never renders it (its ?key would otherwise be reflected unchecked).
  if (auth.via !== 'key') return res.status(400).json({ error: 'Use the dashboard, or add format=json' });
  return res.status(200).send(renderPage({ awaiting, dispatched, key: req.query.key, since: days }));
}
