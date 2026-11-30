// api/stock-sync.js
// Nightly stock sync: tallies the day's paid web-shop orders from Stripe and
// commits the decremented inventory/stock.csv to GitHub (one commit → the
// site redeploys with fresh stock). Scheduled by vercel.json crons; can also
// be run by hand with the admin key.
//
//   GET /api/stock-sync                 — Vercel cron (Authorization: Bearer CRON_SECRET)
//   GET /api/stock-sync?key=<admin key> — manual run
//   GET /api/stock-sync?key=...&dryRun=1&days=14 — report only, commit nothing
//
// Idempotency: processed PaymentIntents are stamped metadata.stock_synced and
// skipped forever after. The lookback window is 7 days (Hobby crons can be
// delayed or skipped; the stamps make the wide window free). Ordering is
// commit-first-then-stamp: a crash in between double-counts on the next run —
// stock reads too LOW (a lost sale at worst), never too high (an oversell).
//
// Refunds are not re-incremented automatically — use the dashboard Stock
// tab's "Stock in" adjustment.

import Stripe from 'stripe';
import { Resend } from 'resend';
import { applyAndCommit } from '../lib/stock.js';
import { decodeItems, hasItems } from '../lib/order-items.js';
import { backupAll, measureStorage, readAll, recordHealth, usage as storeUsage, usageLevel, markAlerted } from '../lib/dashboard-store.js';
import { notifyAll } from '../lib/push.js';
import { readClubs } from '../lib/clubs.js';
import { buildFeed } from './admin.js';
import todayLib from '../lib/today.cjs';
import { purgeTrash } from '../lib/docs.js';
import { isStoreConfigured } from '../lib/bank-orders.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const DEFAULT_DAYS = 7;
const MAX_DAYS = 30;

function authorized(req) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization === `Bearer ${secret}`) return true;
  const key = process.env.proton_export_key;
  return Boolean(key && req.query.key === key);
}

function parseItems(meta) {
  // Line items live in the `items`, `items_2`… metadata chunks (lib/order-items.js
  // decodes both the chunked tuple format and the legacy single value). An
  // order that carries items but yields none is a reported skip, never a crash.
  const items = decodeItems(meta);
  return items.length ? items : null;
}

async function sendSummary({ to, subject, lines }) {
  const key = process.env.proton_resend_key || process.env.Resend_Backend_Key;
  if (!key) return;
  try {
    await new Resend(key).emails.send({
      from: 'Proton Lab CC <noreply@protonlab.cc>',
      to,
      subject,
      text: lines.join('\n'),
    });
  } catch (err) {
    console.error('Stock-sync summary email failed:', err.message);
  }
}

// Club-shop payments are made-to-order kit (and share handles like socks with
// the retail range), so they must never move inventory/stock.csv. Same rule as
// the webhook's channel + the dashboard's streamOf(): new `channel` metadata,
// else a club handle, else a club name other than Proton Lab.
function isClubOrder(meta) {
  if (!meta) return false;
  if (meta.channel === 'club') return true;
  if (String(meta.club_handle || '').trim()) return true;
  const club = String(meta.club || '').trim();
  return !!club && club.toLowerCase() !== 'proton lab';
}

// Stamp skipped club PIs so the nightly scan stops re-reading them; the stamp
// value says why. Never called on a dry run.
async function stampClubSkipped(ids) {
  const stamped = [];
  const stamp = `skipped-club:${new Date().toISOString().slice(0, 10)}`;
  for (const id of ids) {
    try { await stripe.paymentIntents.update(id, { metadata: { stock_synced: stamp } }); stamped.push(id); }
    catch (err) { console.error('Failed to stamp skipped-club on', id, err.message); }
  }
  return stamped;
}

// ─── Morning job: Today digest (push) + Monday weekly summary ────────────────
// Inputs are gathered once and shared: dashboard state (1 Blob read), the
// order feed (Stripe + bank orders, 60 days) and the clubs roster.
export async function gatherMorning(now = new Date()) {
  const [state, feed, clubs] = await Promise.all([
    isStoreConfigured() ? readAll().catch((err) => { console.error('morning: state', err?.message); return null; }) : null,
    buildFeed(60, { lookupContacts: false }).catch((err) => { console.error('morning: feed', err?.message); return null; }),
    readClubs().then((r) => r.clubs).catch((err) => { console.error('morning: clubs', err?.message); return null; }),
  ]);
  const sec = (k) => state?.sections?.[k]?.data;
  const today = todayLib.todayItems({ orders: sec('orders'), manual: sec('manual'), windows: sec('clubshops')?.windows, planner: sec('planner'), rnd: sec('rnd'), feed, clubs }, now);
  return { state, feed, clubs, today };
}

// `status` = one line on the nightly jobs + Blob usage, e.g.
// "Backup ✓ · stock sync ✓ · storage 34%" (2026-11-27).
export function digestMessage(today, status) {
  const lines = today.sections.flatMap((s) => s.items.slice(0, 2).map((i) => `${i.title} — ${i.sub}`)).slice(0, status ? 2 : 3);
  if (status) lines.push(status);
  return { title: `Today: ${today.summary}`, body: lines.join('\n'), url: '/dashboard#view=today', tag: 'today' };
}

export function statusLine(health, level) {
  const mark = (ok) => (ok === false ? '✗' : ok ? '✓' : '–');
  const h = health || {};
  return `Backup ${mark(h.backupOk)} · stock sync ${mark(h.stockSyncOk)}${level ? ` · storage ${level.pct}%` : ''}`;
}

// Usage reminders: one push at 70% and one at 90% each month.
async function usageReminder(level, dryRun) {
  if (!level || !level.level) return null;
  const key = `usage-${level.level}:${new Date().toISOString().slice(0, 7)}`;
  if (dryRun || !(await markAlerted(key))) return null;
  return notifyAll({ title: `Storage use at ${level.pct}% of this month's budget`,
    body: `Vercel Blob: writes ${level.writes}% · reads ${level.reads}% · storage ${level.storage}% of the monthly budget. Use beyond the plan's allowance is billed.`,
    url: '/dashboard#view=today', tag: 'usage' });
}

async function morningJob(req, res, { dryRun }) {
  const now = new Date();
  const data = await gatherMorning(now);
  const { today } = data;
  let level = null, health = null;
  if (isStoreConfigured()) {
    try { const u = await storeUsage(); level = usageLevel(u); health = u.health; } catch (err) { console.error('morning: usage', err?.message); }
  }
  const status = statusLine(health, level);
  let push = null;
  if (today.total && !dryRun) push = await notifyAll(digestMessage(today, status));
  const reminder = await usageReminder(level, dryRun).catch((err) => { console.error('usage reminder', err?.message); return null; });
  let weekly = null;
  if (now.getUTCDay() === 1 || req.query.weekly === '1') {
    try {
      const { sendWeeklySummary } = await import('../lib/weekly-summary.js');
      weekly = await sendWeeklySummary({ ...data, now, dryRun });
    } catch (err) {
      console.error('weekly summary failed', err?.message);
      weekly = { error: String(err?.message || err).slice(0, 200) };
    }
  }
  if (dryRun && req.query.format === 'html' && weekly?.html) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(200).send(weekly.html);
  }
  return res.status(200).json({
    ok: true, job: 'morning', dryRun,
    today: { summary: today.summary, counts: today.counts, total: today.total },
    digest: today.total ? digestMessage(today, status) : null,
    status, usage: level, reminder,
    push,
    weekly: weekly ? { sent: !!weekly.sent, to: weekly.to, subject: weekly.subject, error: weekly.error || null } : null,
  });
}

// Record the nightly run on the dashboard state (Today banner + digest line)
// and push straight away when something failed. Never throws.
async function nightlyHealth(patch) {
  try { await recordHealth(patch); } catch (err) { console.error('health record failed', err?.message); }
  const failed = patch.backupOk === false ? ['Dashboard backup failed', patch.backupError] : patch.stockSyncOk === false ? ['Nightly stock sync failed', patch.stockSyncError] : null;
  if (failed) await notifyAll({ title: failed[0], body: String(failed[1] || 'See the Vercel logs.').slice(0, 160), url: '/dashboard#view=today', tag: 'health' }).catch(() => null);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!authorized(req)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const dryRun = req.query.dryRun === '1';

  // Second daily cron (vercel.json, 07:00 UTC): the Today digest push, plus
  // the weekly summary email on Mondays. Never touches stock.
  if (req.query.job === 'morning') return morningJob(req, res, { dryRun });

  // Nightly copy of the order dashboard's state (lib/dashboard-store.js) —
  // dashboard/backups/YYYY-MM-DD/, 30 days kept. Never blocks the stock sync.
  let backup = null;
  if (!dryRun && isStoreConfigured()) {
    try {
      backup = await backupAll();
      backup.trash = await purgeTrash().catch((err) => ({ error: err?.message }));
      if (new Date().getUTCDay() === 0) backup.storage = await measureStorage();   // weekly storage total for the usage meter
    }
    catch (err) { console.error('dashboard backup failed', err?.message); backup = { error: String(err?.message || err).slice(0, 200) }; }
    await nightlyHealth({ backupAt: new Date().toISOString(), backupOk: !backup?.error, backupError: backup?.error || null });
  }

  const days = Math.min(/^\d+$/.test(req.query.days || '') ? Number(req.query.days) : DEFAULT_DAYS, MAX_DAYS);
  const sinceTs = Math.floor(Date.now() / 1000) - days * 86400;

  let payments;
  try {
    payments = await stripe.paymentIntents
      .list({ created: { gte: sinceTs }, limit: 100 })
      .autoPagingToArray({ limit: 1000 });
  } catch (err) {
    console.error('Stripe list error:', err);
    return res.status(502).json({ error: 'Failed to read orders from Stripe' });
  }

  const eligible = [];
  const parseFailures = [];
  const clubSkipped = [];   // club-shop payments: made-to-order kit, never retail stock
  for (const p of payments) {
    if (p.status !== 'succeeded') continue;
    if (p.metadata?.stock_synced) continue;
    if (!hasItems(p.metadata)) continue; // pre-metadata era or non-shop payment
    if (isClubOrder(p.metadata)) { clubSkipped.push(p.id); continue; }
    const items = parseItems(p.metadata);
    if (!items) {
      parseFailures.push(p.id);
      continue;
    }
    eligible.push({ id: p.id, items });
  }

  const movements = eligible.flatMap((o) =>
    o.items.map((i) => ({ handle: i.handle, size: i.size, qty: -Math.abs(Number(i.qty) || 0) }))
  );

  if (!movements.length) {
    const clubStamped = dryRun ? [] : await stampClubSkipped(clubSkipped);
    if (!dryRun && isStoreConfigured()) await nightlyHealth({ stockSyncAt: new Date().toISOString(), stockSyncOk: true, stockSyncError: null });
    return res.status(200).json({
      ok: true, dryRun, days, backup,
      scanned: payments.length, orders: 0,
      message: 'nothing to sync',
      parseFailures, clubSkipped: clubSkipped.length, clubStamped: clubStamped.length,
    });
  }

  const piIds = eligible.map((o) => o.id);
  const idList = piIds.length > 20 ? `${piIds.slice(0, 20).join(' ')} +${piIds.length - 20} more` : piIds.join(' ');
  const units = movements.reduce((s, m) => s + Math.abs(m.qty), 0);
  const message = `stock: nightly sync — ${units} units across ${eligible.length} orders\n\n${idList}`;

  if (dryRun) {
    return res.status(200).json({
      ok: true, dryRun: true, days,
      scanned: payments.length, orders: eligible.length, units,
      movements, parseFailures, clubSkipped: clubSkipped.length,
    });
  }

  let result;
  try {
    result = await applyAndCommit(movements, message);
  } catch (err) {
    console.error('Stock sync commit failed:', err);
    if (isStoreConfigured()) await nightlyHealth({ stockSyncAt: new Date().toISOString(), stockSyncOk: false, stockSyncError: String(err.message || err).slice(0, 200) });
    return res.status(502).json({ error: `Stock commit failed: ${err.message}` });
  }
  if (isStoreConfigured()) await nightlyHealth({ stockSyncAt: new Date().toISOString(), stockSyncOk: true, stockSyncError: null });

  // Commit landed — stamp each PI (with one retry) so it is never re-counted.
  const sha7 = (result.commitSha || 'nocommit').slice(0, 7);
  const stamp = `${new Date().toISOString()}:${sha7}`;
  const stampFailures = [];
  for (const id of piIds) {
    let ok = false;
    for (let attempt = 0; attempt < 2 && !ok; attempt++) {
      try {
        await stripe.paymentIntents.update(id, { metadata: { stock_synced: stamp } });
        ok = true;
      } catch (err) {
        if (attempt) {
          console.error('Failed to stamp stock_synced on', id, err.message);
          stampFailures.push(id);
        }
      }
    }
  }

  const clubStamped = await stampClubSkipped(clubSkipped);

  const summaryTo = process.env.STOCK_SYNC_EMAIL;
  if (summaryTo) {
    const lines = [
      `Nightly stock sync — ${new Date().toISOString().slice(0, 10)}`,
      '',
      `Orders processed: ${eligible.length} (${units} units), commit ${sha7}`,
      ...result.applied.map((a) => `  ${a.handle} ${a.size}: ${a.before} → ${a.after} (${a.delta})`),
      ...(result.skipped.length
        ? ['', 'Skipped (no stock row — expected for club kit):',
           ...result.skipped.map((s) => `  ${s.movement.handle || '?'} ${s.movement.size || '?'} (${s.reason})`)]
        : []),
      ...(result.clamped.length
        ? ['', 'CLAMPED AT 0 (sold more than recorded stock — check counts!):',
           ...result.clamped.map((c) => `  ${c.handle} ${c.size}: had ${c.before}, sale wanted ${-c.requested}`)]
        : []),
      ...(stampFailures.length
        ? ['', `STAMP FAILURES — these PIs may double-count next run (harmless, stock reads low) or can be stamped by hand in Stripe: ${stampFailures.join(', ')}`]
        : []),
      ...(clubSkipped.length ? ['', `Club-shop orders skipped (made to order, never retail stock): ${clubSkipped.length}`] : []),
      ...(parseFailures.length ? ['', `Unparseable items metadata (never synced): ${parseFailures.join(', ')}`] : []),
    ];
    await sendSummary({ to: summaryTo, subject: `Stock sync: ${units} units, ${eligible.length} orders`, lines });
  }

  return res.status(200).json({
    ok: true, dryRun: false, days, backup,
    scanned: payments.length, orders: eligible.length, units,
    applied: result.applied, skipped: result.skipped, clamped: result.clamped,
    commitSha: result.commitSha, stampFailures, parseFailures,
  });
}
