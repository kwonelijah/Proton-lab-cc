// emails/bank-transfer-paid.js
// "Payment received" — sent by api/admin.js {action:'mark-paid'} when Elijah
// ticks a bank-transfer order as paid on the dashboard. From here the order is
// confirmed exactly like a Stripe one (production → dispatch emails follow).

import {
  layout, heading, p, facts, sectionTitle, itemRows,
  formatItems, firstName, formatDate, currencySymbol,
} from './theme.js';
import { nextStepLine } from './bank-transfer-received.js';

export function render(order) {
  const greeting = firstName(order);
  const club = order.club && order.club !== 'N/A' ? order.club : null;
  const orderRef = order.ref || order.id;
  const sym = currencySymbol(order.currency);
  // Voucher orders: the member transferred `amountDue`, not the full value.
  const total = `${sym}${parseFloat(order.amountDue ?? order.amount).toFixed(2)}`;
  const items = formatItems(order);
  const paidOn = order.paidAt ? formatDate(order.paidAt) : formatDate(new Date().toISOString());

  const html = layout(`
      ${heading('Payment received')}
      ${p(`Thanks, ${greeting}. We&rsquo;ve received your bank transfer, so your order is confirmed. It goes into ${club ? `the ${club}` : 'the club'} production run once the order window closes. ${nextStepLine(order, club)}`, 32)}
      ${facts([
        { label: 'Paid', value: total, big: true },
        { label: 'Received', value: paidOn },
        { label: 'Order', value: orderRef },
      ])}
      ${sectionTitle('Your order')}
      ${itemRows(order)}
      ${p(`Payment reference ${order.payRef || '—'}. Questions? Reply to this email.`, 0)}
  `, { preheader: `${total} received · order ${orderRef} confirmed` });

  const text = `Hi ${greeting},

We've received your bank transfer of ${total} for order ${orderRef} — thank you. Your order is confirmed and will go into ${club ? `the ${club}` : 'the club'} production run once the order window closes. ${nextStepLine(order, club)}

Order: ${orderRef}
Payment reference: ${order.payRef || '—'}
Items:
${items.text}
Paid: ${total} · ${paidOn}

Questions? Reply to this email.

— Proton Lab CC
protonlab.cc · instagram.com/protonlabcc`;

  return {
    subject: `Payment received${club ? ` — ${club}` : ''} — ${orderRef}`,
    html,
    text,
  };
}
