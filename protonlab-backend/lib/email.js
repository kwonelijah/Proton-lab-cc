// lib/email.js
// Sends order emails to the customer and internal notifications to the team.
// Customer-facing designs live in ../emails/ and render through the shared
// brand theme (emails/theme.js) — do not inline ad-hoc styles here.

import { Resend } from 'resend';
import { COLORS, FONTS, formatShipping, formatItems, currencySymbol } from '../emails/theme.js';
import { render as renderConfirmation } from '../emails/order-confirmation.js';
import { render as renderProduction } from '../emails/order-production.js';
import { render as renderDispatched } from '../emails/order-dispatched.js';
import { render as renderSampleDispatched } from '../emails/sample-dispatched.js';
import { render as renderRiderKit } from '../emails/rider-kit-dispatched.js';
import { render as renderDelivered } from '../emails/order-delivered.js';
import { render as renderReviewRequest } from '../emails/review-request.js';
import { render as renderWelcome } from '../emails/welcome.js';
import { render as renderWomensSurveyCode } from '../emails/womens-survey-code.js';
import { render as renderBankReceived } from '../emails/bank-transfer-received.js';
import { render as renderBankPaid } from '../emails/bank-transfer-paid.js';

const FROM = 'Proton Lab CC <noreply@protonlab.cc>';
const TEAM = 'info@protonlab.cc';

// Construct the Resend client lazily. Doing it at module scope means a missing
// API key throws on import and crashes the whole function (webhook included)
// before any error handling runs — this surfaces it as a handled error instead.
let _resend = null;
function getResend() {
  const key = process.env.proton_resend_key || process.env.Resend_Backend_Key;
  if (!key) throw new Error('RESEND_KEY_MISSING: proton_resend_key is not set in the environment');
  if (!_resend) _resend = new Resend(key);
  return _resend;
}

// Shared send wrapper: skips when the order has no usable customer email,
// normalises Resend errors into { ok, error } results.
async function sendToCustomer(order, { subject, html, text }, options = {}) {
  if (!order.email || order.email === 'N/A') {
    console.warn('No customer email — skipping send:', subject);
    return { ok: false, skipped: 'no-customer-email' };
  }

  let error;
  try {
    ({ error } = await getResend().emails.send({
      from: FROM,
      to: order.email,
      replyTo: TEAM,
      subject,
      html,
      text,
      ...options, // e.g. scheduledAt for the delivered thank-you
    }));
  } catch (e) {
    error = e;
  }

  if (error) {
    console.error(`Failed to send "${subject}" to ${order.email}:`, error);
    return { ok: false, error: error.message || String(error) };
  }
  console.log(`Sent "${subject}" to ${order.email}`);
  return { ok: true };
}

// ─── Customer emails ─────────────────────────────────────────────────────────

export async function sendOrderConfirmation(order) {
  return sendToCustomer(order, renderConfirmation(order));
}

export async function sendOrderInProduction(order) {
  return sendToCustomer(order, renderProduction(order));
}

// Bank-transfer club shops (lib/bank-orders.js): the order-received email
// carrying the account details + payment reference, and the confirmation sent
// when the dashboard tick records the transfer as received.
export async function sendBankTransferReceived(order) {
  return sendToCustomer(order, renderBankReceived(order));
}

export async function sendBankTransferPaid(order) {
  return sendToCustomer(order, renderBankPaid(order));
}

// dispatch: { trackingNumber?, trackingUrl? }
export async function sendOrderDispatched(order, dispatch = {}) {
  return sendToCustomer(order, renderDispatched(order, dispatch));
}

// Samples flow dispatch note — no prices and no follow-up scheduling.
// dispatch: { trackingNumber?, trackingUrl? }
export async function sendSampleDispatched(order, dispatch = {}) {
  return sendToCustomer(order, renderSampleDispatched(order, dispatch));
}

// R&D rider / ambassador kit — dispatch note only, no follow-ups.
export async function sendRiderKitDispatched(order, dispatch = {}) {
  return sendToCustomer(order, renderRiderKit(order, dispatch));
}

// options.scheduledAt (ISO string) lets the dispatch flow schedule this for a
// few days after handover — Resend supports scheduling up to 30 days ahead.
export async function sendOrderDelivered(order, options = {}) {
  return sendToCustomer(order, renderDelivered(order), options);
}

// Review request with the in-email star rating — scheduled by the dispatch
// flow for ~2 weeks after the kit lands (options.scheduledAt, like the
// thank-you). Rendering can fail if REVIEW_TOKEN_SECRET is unset; that is
// surfaced as { ok:false } rather than thrown so dispatch never breaks.
export async function sendReviewRequest(order, options = {}) {
  let rendered;
  try {
    rendered = renderReviewRequest(order);
  } catch (e) {
    console.error('Review request render failed:', e.message || e);
    return { ok: false, error: e.message || String(e) };
  }
  return sendToCustomer(order, rendered, options);
}

// Newsletter welcome with the subscriber's unique 10% code.
export async function sendWelcome(email, { code, expiresAt }) {
  return sendToCustomer({ email }, renderWelcome({ code, expiresAt }));
}

// Women's survey thank-you with the respondent's unique 20% code.
// inDraw: on the women's-line list → the email mentions the giveaway draw.
export async function sendWomensSurveyCode(email, { code, inDraw }) {
  return sendToCustomer({ email }, renderWomensSurveyCode({ code, inDraw }));
}

// Internal copy of a women's-survey submission — every answer, straight to
// the team inbox, replyable to the respondent.
export async function sendWomensSurveyNotification(entry) {
  const label = `padding:10px 0;border-bottom:1px solid ${COLORS.light};font-family:${FONTS.body};font-size:13px;color:${COLORS.grey};vertical-align:top;width:130px;`;
  const value = `padding:10px 0;border-bottom:1px solid ${COLORS.light};font-family:${FONTS.body};font-size:13px;color:${COLORS.black};line-height:1.6;`;
  const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const rows = entry.fields
    .map(([k, v]) => `<tr><td style="${label}">${esc(k)}</td><td style="${value}">${esc(v) || '—'}</td></tr>`)
    .join('');
  const html = `
    <div style="font-family:${FONTS.body};max-width:600px;margin:0 auto;color:${COLORS.black};">
      <h2 style="font-size:16px;margin-bottom:24px;">Women's survey submission${entry.duplicate ? ' (repeat — no new code sent)' : ''}</h2>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
    </div>`;
  const text = entry.fields.map(([k, v]) => `${k}: ${v || '—'}`).join('\n');

  let error;
  try {
    ({ error } = await getResend().emails.send({
      from: FROM,
      to: TEAM,
      replyTo: entry.email,
      subject: `Women's survey — ${entry.email}${entry.duplicate ? ' (repeat)' : ''}${entry.warning ? ` — ${entry.warning}` : ''}`,
      html,
      text,
    }));
  } catch (e) {
    error = e;
  }
  if (error) {
    console.error('Failed to send womens-survey notification:', error);
    return { ok: false, error: error.message || String(error) };
  }
  return { ok: true };
}

// Back-in-stock request, straight to the team inbox. This email IS the
// waitlist record — Resend contacts can't be tagged by product, so restocks
// are answered by searching info@ for the subject line and replying.
export async function sendWaitlistNotification({ email, handle, size }) {
  const subject = `Back in stock request: ${handle}${size ? ` (${size})` : ''} — ${email}`;
  const text = `${email} asked to be notified when ${handle}${size ? ` in size ${size}` : ''} is back in stock.`;
  const html = `
    <div style="font-family:${FONTS.body};max-width:600px;margin:0 auto;color:${COLORS.black};">
      <h2 style="font-size:16px;margin-bottom:16px;">Back in stock request</h2>
      <p style="font-size:13px;line-height:1.6;">${text}</p>
    </div>`;

  let error;
  try {
    ({ error } = await getResend().emails.send({
      from: FROM,
      to: TEAM,
      replyTo: email,
      subject,
      html,
      text,
    }));
  } catch (e) {
    error = e;
  }
  if (error) {
    console.error('Failed to send waitlist notification:', error);
    return { ok: false, error: error.message || String(error) };
  }
  return { ok: true };
}

// ─── Internal team notification ─────────────────────────────────────────────

export async function sendInternalNotification(order) {
  const sym = currencySymbol(order.currency);
  const total = `${sym}${parseFloat(order.amount).toFixed(2)}`;
  const club = order.club && order.club !== 'N/A' ? order.club : '—';
  const orderRef = order.ref || order.id;
  const shipping = formatShipping(order.shipping);
  const itemsFmt = formatItems(order);

  // Delivery service line — this is what tells us which Evri service to book.
  const serviceNames = {
    standard: 'Standard',
    'next-day': 'NEXT-DAY',
    international: 'International',
    club: 'CLUB DELIVERY',
    collection: 'COLLECTION FROM COMMITTEE',
  };
  const shippingCost = parseFloat(order.shippingAmount || '0');
  const service = serviceNames[order.shippingMethod] || 'Standard';
  // Club delivery = the kit travels to the club's distributor with the rest of
  // the club's order; collection = the member picks it up from the club
  // committee. Nothing to book with Evri for this customer either way.
  const deliveryLine = order.shippingMethod === 'club'
    ? 'CLUB DELIVERY — goes to the club in one consignment, no parcel to book'
    : order.shippingMethod === 'collection'
      ? 'COLLECTION FROM COMMITTEE — goes to the club committee with the other collection orders, no parcel to book'
      : `${service} (${order.shippingLabel || 'Standard Delivery'}) — ${shippingCost > 0 ? `${sym}${shippingCost.toFixed(2)}` : 'Free'}`;
  const discountValue = parseFloat(order.discountAmount || '0');
  const discountLine = discountValue > 0
    ? `−${sym}${discountValue.toFixed(2)}${order.promoCode ? ` (code: ${order.promoCode})` : ''}`
    : null;
  // Bank-transfer orders (lib/bank-orders.js) arrive UNPAID — say so loudly,
  // with the reference to look for on the statement and the date it is due.
  const bank = order.payment === 'bank-transfer';
  // Voucher orders (config/vouchers.js): the voucher part is collected from
  // the sponsor on one invoice; the rider transfers only `amountDue`.
  const voucherValue = parseFloat(order.voucherAmount || '0');
  const voucherNote = bank && voucherValue > 0
    ? ` · ${order.voucherLabel || 'Voucher'} ${order.voucherCode || ''} −£${voucherValue.toFixed(2)} (bill the sponsor) · rider pays £${parseFloat(order.amountDue || '0').toFixed(2)}`
    : '';
  const coveredByVoucher = bank && voucherValue > 0 && parseFloat(order.amountDue || '0') <= 0;
  const paymentLine = coveredByVoucher
    ? `BANK TRANSFER SHOP — covered in full by ${order.voucherLabel || 'voucher'} ${order.voucherCode || ''} (−£${voucherValue.toFixed(2)}, bill the sponsor) · already marked paid, nothing to transfer`
    : bank
    ? `BANK TRANSFER — awaiting payment${voucherNote} · reference ${order.payRef || '—'}${order.payBy ? ` · due ${new Date(order.payBy).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : ''} · tick "Payment received" on the dashboard when it lands`
    : null;
  const idLabel = bank ? 'Order id' : 'Stripe ref';
  const subjectPrefix = coveredByVoucher ? 'New bank-transfer order (covered by voucher)' : bank ? 'New bank-transfer order (awaiting payment)' : 'New order';

  const label = `padding:10px 0;border-bottom:1px solid ${COLORS.light};font-family:${FONTS.body};font-size:13px;color:${COLORS.grey};`;
  const value = `padding:10px 0;border-bottom:1px solid ${COLORS.light};font-family:${FONTS.body};font-size:13px;color:${COLORS.black};`;

  const html = `
    <div style="font-family:${FONTS.body};max-width:600px;margin:0 auto;color:${COLORS.black};">
      <h2 style="font-size:16px;margin-bottom:24px;">${coveredByVoucher ? 'New bank-transfer order — covered by voucher' : bank ? 'New bank-transfer order — awaiting payment' : 'New Order'}</h2>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
        <tr>
          <td style="${label}width:100px;">Order</td>
          <td style="${value}font-weight:bold;">${orderRef}</td>
        </tr>
        <tr>
          <td style="${label}">Club</td>
          <td style="${value}">${club}</td>
        </tr>
        <tr>
          <td style="${label}">Customer</td>
          <td style="${value}">${order.name}</td>
        </tr>
        <tr>
          <td style="${label}">Email</td>
          <td style="${value}"><a href="mailto:${order.email}" style="color:${COLORS.black};">${order.email}</a></td>
        </tr>
        <tr>
          <td style="${label}">Phone</td>
          <td style="${value}"><a href="tel:${order.phone}" style="color:${COLORS.black};">${order.phone}</a></td>
        </tr>
        <tr>
          <td style="${label}vertical-align:top;">Items</td>
          <td style="${value}line-height:1.6;">${itemsFmt.html}</td>
        </tr>
        <tr>
          <td style="${label}vertical-align:top;">Deliver to</td>
          <td style="${value}line-height:1.6;">${shipping ? shipping.html : 'No address collected'}</td>
        </tr>
        <tr>
          <td style="${label}">Delivery service</td>
          <td style="${value}${order.shippingMethod === 'next-day' ? 'font-weight:bold;' : ''}">${deliveryLine}</td>
        </tr>
        ${discountLine ? `
        <tr>
          <td style="${label}">Discount</td>
          <td style="${value}">${discountLine}</td>
        </tr>` : ''}
        ${paymentLine ? `
        <tr>
          <td style="${label}">Payment</td>
          <td style="${value}font-weight:bold;">${paymentLine}</td>
        </tr>` : ''}
        <tr>
          <td style="${label}">${idLabel}</td>
          <td style="${value}font-size:12px;color:${COLORS.grey};">${order.id}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;font-family:${FONTS.body};font-size:13px;color:${COLORS.grey};">Total</td>
          <td style="padding:10px 0;font-family:${FONTS.body};font-size:13px;font-weight:bold;">${total}</td>
        </tr>
      </table>
    </div>
  `;

  let error;
  try {
    ({ error } = await getResend().emails.send({
      from: FROM,
      to: TEAM,
      subject: `${subjectPrefix}: ${orderRef} — ${order.name}`,
      html,
      text: `New order\n\nOrder: ${orderRef}\nClub: ${club}\nCustomer: ${order.name} (${order.email})\nPhone: ${order.phone}\nItems:\n${itemsFmt.text}\nDeliver to:\n${shipping ? shipping.text : 'No address collected'}\nDelivery service: ${deliveryLine}\n${discountLine ? `Discount: ${discountLine}\n` : ''}${paymentLine ? `Payment: ${paymentLine}\n` : ''}Total: ${total}\n${idLabel}: ${order.id}`,
    }));
  } catch (e) {
    error = e;
  }

  if (error) {
    console.error('Failed to send internal notification:', error);
    return { ok: false, error: error.message || String(error) };
  }
  console.log(`Internal notification sent for order ${order.id}`);
  return { ok: true };
}
