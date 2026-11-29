// emails/order-confirmation.js
// Customer order confirmation — sent from the Stripe webhook on payment.
// v2 design (theme.js): key facts row (order, date, total), item rows, money
// block with tabular figures, delivery address.

import {
  layout, heading, p, facts, sectionTitle, itemRows, money, block,
  formatShipping, formatItems, firstName, formatDate, shortDate, currencySymbol, clubOf,
} from './theme.js';

export function render(order) {
  const greeting = firstName(order);
  // Subject line: the first two product names, then "+N more" — a 20-line club
  // order must not produce a 500-character subject. The body lists every line.
  const names = Array.isArray(order.lineItems)
    ? [...new Set(order.lineItems.map((i) => i.name || i.handle).filter(Boolean))]
    : [];
  const products = names.length
    ? names.length <= 2
      ? names.join(', ')
      : `${names.slice(0, 2).join(', ')} +${names.length - 2} more`
    : order.product || 'your order';
  const club = clubOf(order);
  const orderRef = order.ref || order.id;
  const sym = currencySymbol(order.currency);
  const totalValue = parseFloat(order.amount);
  const total = `${sym}${totalValue.toFixed(2)}`;
  const shipping = formatShipping(order.shipping);
  const items = formatItems(order);
  const date = formatDate(order.date);

  // Delivery + discount lines. Older orders (pre-shipping) won't have these fields.
  const shippingCost = parseFloat(order.shippingAmount || '0');
  const deliveryValue = shippingCost > 0 ? `${sym}${shippingCost.toFixed(2)}` : 'Free';
  const delivery = order.shippingLabel ? `${order.shippingLabel} — ${deliveryValue}` : null;
  const discountValue = parseFloat(order.discountAmount || '0');
  const discount = discountValue > 0
    ? `−${sym}${discountValue.toFixed(2)}${order.promoCode ? ` (${order.promoCode})` : ''}`
    : null;
  const subtotal = totalValue - shippingCost + discountValue;

  // International (non-UK) orders pass through customs — Proton Lab covers
  // VAT/duties, so say it plainly on the order record.
  const customsNote = order.shippingMethod === 'international'
    ? 'Proton Lab covers customs charges and import duties, so there’s nothing to pay on arrival.'
    : null;

  // Club-delivery orders travel to the club's distributor with the rest of the
  // club's kit, and collection orders are picked up from the club committee —
  // no parcel to this customer either way, so say where it will turn up.
  const nextStep = order.shippingMethod === 'club'
    ? `Your kit travels to ${club || 'your club'} with the rest of the club order and the club hands it out. Nothing will be posted to you.`
    : order.shippingMethod === 'collection'
      ? `Your kit goes to the ${club || 'club'} committee for you to collect. They’ll tell you when it’s ready.`
      : 'We’ll email you again as soon as it ships.';

  const html = layout(`
      ${heading('Order confirmed')}
      ${p(`Thanks, ${greeting}. ${nextStep}`, 32)}
      ${facts([
        { label: 'Order', value: orderRef },
        { label: 'Date', value: shortDate(order.date) },
        { label: 'Total', value: total, big: true },
      ])}
      ${sectionTitle(club ? `Your ${club} order` : 'Your order')}
      ${itemRows(order)}
      ${money([
        (order.shippingLabel || discount) && { label: 'Subtotal', value: `${sym}${subtotal.toFixed(2)}` },
        order.shippingLabel && { label: order.shippingLabel, value: deliveryValue },
        discount && { label: `Discount${order.promoCode ? ` (${order.promoCode})` : ''}`, value: `&minus;${sym}${discountValue.toFixed(2)}` },
        { label: 'Total paid', value: total, total: true },
      ])}
      ${shipping ? block('Delivering to', shipping.html) : ''}
      ${customsNote ? p(customsNote, 28) : ''}
      ${p('Questions about your order? Reply to this email.', 0)}
  `, { preheader: `Order ${orderRef} · ${total} · we’ll email again when it ships` });

  const text = `Hi ${greeting},

Thanks for your order${club ? ` at ${club}` : ''}. ${nextStep}

Order: ${orderRef}
Items:
${items.text}
${delivery ? `Delivery: ${delivery}\n` : ''}${discount ? `Discount: ${discount}\n` : ''}Total: ${total}
${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}Date: ${date}
${customsNote ? `\n${customsNote}\n` : ''}
Questions? Reply to this email.

Proton Lab
protonlab.cc · instagram.com/protonlabcc`;

  return {
    subject: `Order confirmed: ${products}${club ? ` (${club})` : ''}`,
    html,
    text,
  };
}
