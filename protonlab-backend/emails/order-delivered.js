// emails/order-delivered.js
// Post-delivery thank-you — scheduled at dispatch time for a few days after,
// so the wording avoids claiming certainty about the delivery date.

import { layout, heading, p, button, firstName, C } from './theme.js';

export function render(order) {
  const greeting = firstName(order);
  const orderRef = order.ref || order.id;

  const html = layout(`
      ${heading('Enjoy the new kit')}
      ${p(`Hi ${greeting}, your order should be with you by now. We hope the first ride in it is a good one.`)}
      ${p(`If you post a photo, tag <a href="https://www.instagram.com/protonlabcc/" style="color:${C.ink};font-weight:600;">@protonlabcc</a>. We share our favourites.`, 32)}
      ${button('See @protonlabcc', 'https://www.instagram.com/protonlabcc/')}
      ${p('Something not right with the fit? Reply to this email and we’ll sort it.', 0)}
  `, { preheader: 'Your kit should be with you. Tag @protonlabcc on your first ride.' });

  const text = `Hi ${greeting}, your order should be with you by now. We hope the first ride in it is a good one.

If you post a photo, tag @protonlabcc. We share our favourites.

Something not right with the fit? Reply to this email and we'll sort it.

Proton Lab (order ${orderRef})
protonlab.cc · instagram.com/protonlabcc`;

  return { subject: 'Your kit has landed', html, text };
}
