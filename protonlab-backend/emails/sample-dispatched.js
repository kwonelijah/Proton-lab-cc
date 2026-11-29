// emails/sample-dispatched.js
// Samples dispatch note — sent from the dashboard's Samples flow when a
// sample parcel is handed to Evri. Deliberately minimal next to the order
// emails: no order reference, no prices and no order value anywhere, and the
// send path schedules no thank-you or review follow-ups.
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
      ${heading('Your samples are on their way')}
      ${p(`Hi ${greeting}. Your kit samples have left us with Evri.`, 32)}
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

  const text = `Hi ${greeting}. Your kit samples have left us with Evri and should arrive in 2-4 working days.

In the parcel:
${items.text}
${trackingNumber ? `Tracking: ${trackingNumber}\n` : ''}${trackingUrl ? `Track your delivery: ${trackingUrl}\n` : ''}${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}
Proton Lab`;

  return { subject: 'Your Proton Lab samples are on their way', html, text };
}
