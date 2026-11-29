// emails/order-production.js
// "Your kit is in production" — sent to every web-shop customer of a club
// when the club's batch is moved into production on the order dashboard.

import { layout, heading, p, facts, sectionTitle, itemRows, formatItems, firstName, clubOf } from './theme.js';

export function render(order) {
  const greeting = firstName(order);
  const club = clubOf(order);
  const orderRef = order.ref || order.id;
  const items = formatItems(order);
  const lead = `your ${club ? `${club} ` : ''}order is being made. Every piece is printed and cut to order, so this stage takes a few weeks. We’ll email you the day it ships.`;

  const html = layout(`
      ${heading('Your kit is in production')}
      ${p(`Hi ${greeting}, ${lead}`, 32)}
      ${facts([
        { label: 'Order', value: orderRef },
        { label: 'Stage', value: 'In production' },
        { label: 'Next', value: 'Dispatch' },
      ])}
      ${sectionTitle('Being made')}
      ${itemRows(order)}
      ${p('Questions? Reply to this email.', 0)}
  `, { preheader: `Order ${orderRef} is being made. Next stop: dispatch.` });

  const text = `Hi ${greeting}, ${lead}

Order: ${orderRef}
Items:
${items.text}

Questions? Reply to this email.

Proton Lab
protonlab.cc · instagram.com/protonlabcc`;

  return { subject: `Your kit is in production (${orderRef})`, html, text };
}
