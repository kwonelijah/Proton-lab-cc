// emails/bank-transfer-received.js
// "Your order is received — here's how to pay" — sent by
// api/bank-transfer-order.js the moment a member of a bank-transfer club shop
// places an order. Carries Proton Lab's account details (order.bank, from the
// environment) and the order's unique payment reference (order.payRef): the
// transfer is matched to the order by that reference, so it is the one thing
// the email asks the customer to copy exactly. Payment is due by order.payBy.

import {
  layout, heading, p, facts, sectionTitle, itemRows, money, block, detailTable,
  formatShipping, formatItems, firstName, formatDate, currencySymbol, C,
} from './theme.js';

// What happens after payment, by delivery mode — mirrors order-confirmation.js.
export function nextStepLine(order, club) {
  return order.shippingMethod === 'club'
    ? `Your kit will be delivered to ${club || 'your club'} with the rest of the club's order, and the club will hand it out — there's nothing to post.`
    : order.shippingMethod === 'collection'
      ? `Your kit will go to the ${club || 'club'} committee for you to collect — there's nothing to post, and they'll let you know when it's ready.`
      : "We'll be in touch once your kit ships.";
}

export function render(order) {
  const greeting = firstName(order);
  const club = order.club && order.club !== 'N/A' ? order.club : null;
  const orderRef = order.ref || order.id;
  const sym = currencySymbol(order.currency);
  const total = `${sym}${parseFloat(order.amount).toFixed(2)}`;
  // Voucher orders: `amount` is the full order value; the member transfers
  // `amountDue`. Fully covered orders are already paid, so no bank details.
  const voucherValue = parseFloat(order.voucherAmount || '0');
  const dueValue = parseFloat(order.amountDue ?? order.amount);
  const due = `${sym}${dueValue.toFixed(2)}`;
  const voucherRow = voucherValue > 0 ? `−${sym}${voucherValue.toFixed(2)}` : null;
  const voucherName = order.voucherLabel || 'Voucher';
  const covered = voucherValue > 0 && dueValue <= 0;
  const shipping = formatShipping(order.shipping);
  const items = formatItems(order);
  const date = formatDate(order.date);
  const payBy = order.payBy ? formatDate(order.payBy) : null;
  const bank = order.bank || {};
  const shippingCost = parseFloat(order.shippingAmount || '0');
  const delivery = order.shippingLabel
    ? `${order.shippingLabel} — ${shippingCost > 0 ? `${sym}${shippingCost.toFixed(2)}` : 'Free'}`
    : null;
  const customsNote = order.shippingMethod === 'international'
    ? "Customs charges and import duties are covered by Proton Lab — there's nothing extra to pay on arrival."
    : null;
  const transferKind = bank.iban ? 'bank transfer' : 'UK bank transfer';

  if (covered) return renderCovered({ order, greeting, club, orderRef, total, voucherRow, voucherName, items, delivery, shipping, date, customsNote });

  const shipLine = order.shippingLabel && { label: order.shippingLabel, value: shippingCost > 0 ? `${sym}${shippingCost.toFixed(2)}` : 'Free' };
  const html = layout(`
      ${heading('Order received: how to pay')}
      ${p(`Thanks, ${greeting}. To confirm your ${club ? `${club} ` : ''}order, pay <strong>${due}</strong> by ${transferKind}${payBy ? ` by <strong>${payBy}</strong>` : ''}, using the reference below exactly as written. That&rsquo;s how we match your payment to your order.`, 32)}
      ${facts([
        { label: 'Amount to pay', value: due, big: true },
        payBy && { label: 'Pay by', value: payBy },
        { label: 'Reference', value: order.payRef || orderRef },
      ])}
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 36px 0;"><tr>
        <td style="background:${C.card};padding:24px 24px 0 24px;">
          ${sectionTitle('Pay by bank transfer')}
          ${detailTable([
            { label: 'Account name', value: bank.accountName || '—' },
            { label: 'Sort code', value: bank.sortCode || '—' },
            { label: 'Account number', value: bank.accountNumber || '—' },
            bank.iban && { label: 'IBAN', value: bank.iban },
            bank.bic && { label: 'BIC', value: bank.bic },
            { label: 'Reference', value: order.payRef || orderRef, bold: true },
            { label: 'Amount', value: due, bold: true },
          ])}
        </td>
      </tr></table>
      ${p(`When your payment arrives we&rsquo;ll email to confirm, and your kit joins the club&rsquo;s production run. ${nextStepLine(order, club)}${payBy ? ` Orders still unpaid after ${payBy} may be cancelled.` : ''}`, 36)}
      ${sectionTitle(`Order ${orderRef} &middot; ${date}`)}
      ${itemRows(order)}
      ${money([
        shipLine,
        { label: 'Total', value: total, total: !voucherRow },
        voucherRow && { label: voucherName, value: voucherRow.replace('−', '&minus;') },
        voucherRow && { label: 'To pay', value: due, total: true },
      ])}
      ${shipping ? block('Delivering to', shipping.html) : ''}
      ${customsNote ? p(customsNote, 28) : ''}
      ${p('Questions? Reply to this email.', 0)}
  `, { preheader: `Pay ${due}${payBy ? ` by ${payBy}` : ''} · reference ${order.payRef || orderRef}` });

  const text = `Hi ${greeting},

Thank you for your order at ${club || 'Proton Lab'}. To confirm it, please pay ${due} by ${transferKind}${payBy ? ` by ${payBy}` : ''} using the payment reference below. We match payments to orders by that reference, so please copy it exactly.

Payment reference: ${order.payRef || orderRef}
Amount: ${due}
Account name: ${bank.accountName || '—'}
Sort code: ${bank.sortCode || '—'}
Account number: ${bank.accountNumber || '—'}
${bank.iban ? `IBAN: ${bank.iban}\n` : ''}${bank.bic ? `BIC: ${bank.bic}\n` : ''}${payBy ? `Pay by: ${payBy}\n` : ''}
Once your payment arrives we'll email you to confirm, and your kit joins the club's production run. ${nextStepLine(order, club)}${payBy ? ` Orders still unpaid after ${payBy} may be cancelled.` : ''}

Order: ${orderRef}
Items:
${items.text}
${delivery ? `Delivery: ${delivery}\n` : ''}Total: ${total}
${voucherRow ? `${voucherName}: ${voucherRow}\nTo pay: ${due}\n` : ''}${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}Date: ${date}
${customsNote ? `\n${customsNote}\n` : ''}
Questions? Reply to this email.

— Proton Lab CC
protonlab.cc · instagram.com/protonlabcc`;

  return {
    subject: `Order received${club ? ` — ${club}` : ''} — pay by bank transfer (${order.payRef || orderRef})`,
    html,
    text,
  };
}

// A voucher covered the whole order: nothing to transfer, the order is paid
// and goes straight into the club's production run.
function renderCovered({ order, greeting, club, orderRef, total, voucherRow, voucherName, items, delivery, shipping, date, customsNote }) {
  const html = layout(`
      ${heading('Order confirmed')}
      ${p(`Thanks, ${greeting}. Your ${voucherName.toLowerCase()} covers this order in full, so there&rsquo;s nothing to pay. Your kit joins the club&rsquo;s production run. ${nextStepLine(order, club)}`, 32)}
      ${facts([
        { label: 'Order', value: orderRef },
        { label: 'Date', value: date },
        { label: 'To pay', value: 'Nothing', big: true },
      ])}
      ${sectionTitle(club ? `Your ${club} order` : 'Your order')}
      ${itemRows(order)}
      ${money([
        delivery && { label: 'Delivery', value: delivery.split(' — ').pop() },
        { label: 'Total', value: total },
        { label: voucherName, value: String(voucherRow).replace('−', '&minus;') },
        { label: 'To pay', value: 'Nothing, covered by your voucher', total: true },
      ])}
      ${shipping ? block('Delivering to', shipping.html) : ''}
      ${customsNote ? p(customsNote, 28) : ''}
      ${p('Questions? Reply to this email.', 0)}
  `, { preheader: `Order ${orderRef} is confirmed. Your voucher covers it in full.` });

  const text = `Hi ${greeting},

Thank you for your order at ${club || 'Proton Lab'}. Your ${voucherName.toLowerCase()} covers it in full, so there's nothing to pay — your kit joins the club's production run. ${nextStepLine(order, club)}

Order: ${orderRef}
Items:
${items.text}
${delivery ? `Delivery: ${delivery}\n` : ''}Total: ${total}
${voucherName}: ${voucherRow}
To pay: nothing — covered by your voucher
${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}Date: ${date}
${customsNote ? `\n${customsNote}\n` : ''}
Questions? Reply to this email.

— Proton Lab CC
protonlab.cc · instagram.com/protonlabcc`;

  return {
    subject: `Order confirmed${club ? ` — ${club}` : ''} — covered by your voucher (${orderRef})`,
    html,
    text,
  };
}
