// emails/order-dispatched.js
// Dispatch notification — sent when a parcel is handed to Evri.
// Expects `dispatch`: { trackingNumber?, trackingUrl? }. Both optional so the
// email still reads correctly if a tracking ref isn't available yet.

import {
  layout, heading, p, facts, sectionTitle, itemRows, block, button,
  formatShipping, formatItems, firstName, clubOf,
} from './theme.js';
import { EUROPE_COUNTRIES } from '../config/shipping.js';

export function render(order, dispatch = {}) {
  const greeting = firstName(order);
  const orderRef = order.ref || order.id;
  const shipping = formatShipping(order.shipping);
  const items = formatItems(order);
  const { trackingNumber, trackingUrl } = dispatch;
  const m = order.shippingMethod;
  const club = clubOf(order);

  // Delivery estimate depends on the service booked — international is 5–10
  // working days, next-day is 1, standard 2–4 (config/shipping.js). Checkout
  // only sells international delivery to Europe, but the dashboard can dispatch
  // a manual order anywhere, so name the region by the destination.
  const country = String(order.shipping?.address?.country || '').toUpperCase();
  const region = EUROPE_COUNTRIES.includes(country) || country === 'IE' ? 'European' : 'International';
  const eta = m === 'international' ? '5–10 days' : m === 'next-day' ? 'Next day' : '2–4 days';
  const etaText = m === 'international' ? '5-10 working days' : m === 'next-day' ? 'the next working day' : '2-4 working days';

  // Club delivery: the parcel goes to the club's distributor, who hands the kit
  // out; collection: it goes to the club committee for the member to pick up.
  const lead = m === 'club'
    ? `Your kit has left us as part of the ${club || 'club'} consignment. The club will hand it out when it arrives.`
    : m === 'collection'
      ? `Your kit is on its way to the ${club ? `${club} ` : 'club '}committee, who’ll let you know when it’s ready to collect.`
      : `Your kit has left us with Evri${m === 'international' ? ` (${region.toLowerCase()} delivery)` : ''}.`;

  const customsNote = m === 'international'
    ? 'Proton Lab covers customs charges and import duties, so there’s nothing to pay on arrival.'
    : null;

  const html = layout(`
      ${heading('Your kit is on its way')}
      ${p(`Hi ${greeting}. ${lead}`, 32)}
      ${facts([
        { label: 'Arrives in', value: eta.replace('–', '&ndash;'), big: true },
        trackingNumber && { label: 'Tracking', value: trackingNumber },
        { label: 'Order', value: orderRef },
      ])}
      ${trackingUrl ? button('Track delivery', trackingUrl) : ''}
      ${sectionTitle('In the parcel')}
      ${itemRows(order)}
      ${shipping ? block('Delivering to', shipping.html) : ''}
      ${customsNote ? p(customsNote, 28) : ''}
      ${p('Questions? Reply to this email.', 0)}
  `, { preheader: `Arrives in ${eta}${trackingNumber ? ` · tracking ${trackingNumber}` : ''}` });

  const text = `Hi ${greeting}. ${lead} Expected in ${etaText}.

Order: ${orderRef}
Items:
${items.text}
${trackingNumber ? `Tracking: ${trackingNumber}\n` : ''}${trackingUrl ? `Track your delivery: ${trackingUrl}\n` : ''}${shipping ? `Delivery Address:\n${shipping.text}\n` : ''}${customsNote ? `\n${customsNote}\n` : ''}
Questions? Reply to this email.

Proton Lab`;

  return { subject: `Dispatched: your kit is on its way (${orderRef})`, html, text };
}
