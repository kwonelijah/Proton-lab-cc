// emails/rider-kit-dispatched.js
// R&D rider / ambassador kit — sent from the dashboard's R&D section when kit
// for a rider is handed to Evri. Separate from the club samples note
// (sample-dispatched.js): no prices, no order reference, no follow-ups.
// Expects `dispatch`: { trackingNumber?, trackingUrl? } — both optional.

import {
  layout, heading, p, facts, sectionTitle, itemRows, block, button,
  formatShipping, formatItems, firstName,
} from './theme.js';

export function render(order, dispatch = {}) {
  const greeting = firstName(order);
  const shipping = formatShipping(order.shipping);
  const items = formatItems(order);
  const { trackingNumber, trackingUrl } = dispatch;

  const html = layout(`
      ${heading('Your Proton Lab kit is on its way')}
      ${p(`Hi ${greeting}. Your kit has left us with Evri. Enjoy riding in it.`, 32)}
      ${facts([
        { label: 'Arrives in', value: '2&ndash;4 days', big: true },
        trackingNumber && { label: 'Tracking', value: trackingNumber },
      ])}
      ${trackingUrl ? button('Track delivery', trackingUrl) : ''}
      ${sectionTitle('In the parcel')}
      ${itemRows(order)}
      ${shipping ? block('Delivering to', shipping.html) : ''}
      ${p('Questions? Reply to this email.', 0)}
  `, { preheader: `Arrives in 2–4 days${trackingNumber ? ` · tracking ${trackingNumber}` : ''}` });

  const text = `Hi ${greeting}. Your Proton Lab kit has left us with Evri and should arrive in 2-4 working days.

In the parcel:
${items.text}
${trackingNumber ? `Tracking: ${trackingNumber}\n` : ''}${trackingUrl ? `Track your delivery: ${trackingUrl}\n` : ''}${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}
Proton Lab`;

  return { subject: 'Your Proton Lab kit is on its way', html, text };
}
