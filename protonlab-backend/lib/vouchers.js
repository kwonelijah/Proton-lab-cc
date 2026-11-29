// lib/vouchers.js
// Looks up and applies the single-use vouchers in config/vouchers.js for
// bank-transfer orders (api/bank-transfer-order.js). A code is "used" while
// any non-cancelled bank order carries it — there is no separate ledger, so
// cancelling an order on the dashboard frees the code again.

import { VOUCHERS } from '../config/vouchers.js';
import { listBankOrders } from './bank-orders.js';

export const normaliseCode = (code) =>
  typeof code === 'string' ? code.toUpperCase().replace(/\s+/g, '').slice(0, 40) : '';

// The voucher definition a code belongs to for this club, or null.
export function findVoucher(code, clubHandle) {
  const c = normaliseCode(code);
  if (!c) return null;
  const def = VOUCHERS[clubHandle];
  if (!def || !def.codes.some((x) => normaliseCode(x) === c)) return null;
  return { code: c, amount: def.amount, label: def.label || 'Voucher' };
}

export function clubTakesVouchers(clubHandle) {
  return !!VOUCHERS[clubHandle];
}

export async function isVoucherUsed(code) {
  const c = normaliseCode(code);
  const orders = await listBankOrders();
  return orders.some((o) => !o.cancelledAt && normaliseCode(o.voucher?.code) === c);
}

// Pence taken off an order of `total` pence: never more than the order.
export const voucherDiscount = (voucher, total) => (voucher ? Math.min(voucher.amount, Math.max(0, total)) : 0);
