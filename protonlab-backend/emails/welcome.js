// emails/welcome.js
// Newsletter welcome — sent by api/subscribe.js with the subscriber's unique
// single-use 10% code. The code only ever travels by email.

import { layout, heading, p, button, codePanel, formatDate, C, F } from './theme.js';

export function render({ code, expiresAt }) {
  const expiry = formatDate(expiresAt);

  // Two on-model shots under the button — the first gallery photo from each
  // product page, both clicking through to the range. Fixed width attrs for
  // Outlook; both photos share the 4:5 aspect so the row stays level.
  const shot = (src, name, pad) => `
          <td style="width:50%;vertical-align:top;padding:${pad};">
            <a href="https://protonlab.cc/shop" style="display:block;"><img src="${src}" alt="${name}" width="266" style="display:block;width:100%;height:auto;border:0;" /></a>
            <div style="font-family:${F};font-size:13px;font-weight:600;color:${C.ink};margin:10px 0 0 0;">${name}</div>
          </td>`;

  const html = layout(`
      ${heading('10% off your first order')}
      ${p('Thanks for signing up. Use the code below at checkout for 10% off anything in the retail range.', 28)}
      ${codePanel(code, `One use. Valid until ${expiry}.`)}
      ${button('Shop the range', 'https://protonlab.cc/shop')}
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 36px 0;"><tr>
        ${shot('https://protonlab.cc/images/products/red-sky-jersey/red-sky-jersey1.jpg', 'Red Sky Jersey', '0 6px 0 0')}
        ${shot('https://protonlab.cc/images/products/ocean-blue-jersey/ocean-blue-jersey1.jpg?v=2', 'Ocean Blue Jersey', '0 0 0 6px')}
      </tr></table>
  `, {
    preheader: `Your code: ${code}. 10% off the retail range.`,
    footnote: 'Not valid on club kit. You&rsquo;re getting this because you signed up at protonlab.cc. Reply &ldquo;unsubscribe&rdquo; and we&rsquo;ll take you off the list.',
  });

  const text = `Thanks for signing up. Use the code below at checkout for 10% off anything in the retail range.

Your code: ${code}
One use. Valid until ${expiry}.

Shop the range: https://protonlab.cc/shop

Not valid on club kit. You're getting this because you signed up at protonlab.cc. Reply "unsubscribe" and we'll take you off the list.

Proton Lab
protonlab.cc · instagram.com/protonlabcc`;

  return { subject: 'Your 10% code', html, text };
}
