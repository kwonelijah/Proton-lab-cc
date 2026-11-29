// emails/review-request.js
// Review request — scheduled at dispatch time for ~2 weeks after the kit
// lands. The star rating and comment box are interactive inside the email
// where the client allows it (Apple Mail / iOS Mail render real forms);
// everywhere else a link-based fallback shows instead, so no client ever
// sees a broken form.
//
// DELIBERATE DEVIATION from theme.js's "no <style> blocks" rule: the
// tap-to-fill stars need :checked selectors, which only work from a
// stylesheet. Gmail and Outlook strip the <style> block entirely — which is
// exactly the detection mechanism: if the block survives, the client can
// also render the form, and the CSS swaps the fallback for the interactive
// version. Everything else in this template is inline, per convention.

import { createHmac } from 'crypto';
import { layout, heading, p, label, small, firstName, C, F } from './theme.js';

const REVIEW_URL = 'https://protonlab.cc/review';

// HMAC token binding order ref + email, so review links can't be forged or
// replayed against other orders. The same secret verifies on the frontend.
export function reviewToken(orderRef, email) {
  const secret = process.env.REVIEW_TOKEN_SECRET;
  if (!secret) throw new Error('REVIEW_TOKEN_SECRET is not set in the environment');
  return createHmac('sha256', secret)
    .update(`${orderRef}|${email.toLowerCase()}`)
    .digest('hex')
    .slice(0, 20);
}

// Minimal HTML-attribute escape for interpolated order refs (club refs can
// contain ampersands or quotes).
const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function render(order) {
  const greeting = firstName(order);
  const orderRef = order.ref || order.id;
  const token = reviewToken(orderRef, order.email);
  const b64 = Buffer.from(order.email.toLowerCase()).toString('base64url');
  const linkBase = `${REVIEW_URL}?o=${encodeURIComponent(orderRef)}&e=${encodeURIComponent(b64)}&t=${token}`;

  // Interactive version (Apple Mail / iOS Mail): a real form submitting as a
  // GET to /review. Hidden by default; revealed only by the gated CSS below.
  const starIn = (n) =>
    `<input type="radio" name="r" value="${n}" id="pl-s${n}" style="display:none;" /><label for="pl-s${n}" style="font-family:${F};font-size:38px;line-height:1;color:${C.hair};padding:0 5px;display:inline-block;cursor:pointer;">&#9733;</label>`;
  const kinetic = `
          <div class="pl-kinetic" style="display:none;mso-hide:all;">
            <form action="${REVIEW_URL}" method="get">
              <input type="hidden" name="o" value="${esc(orderRef)}" />
              <input type="hidden" name="e" value="${b64}" />
              <input type="hidden" name="t" value="${token}" />
              <input type="hidden" name="src" value="form" />
              <div class="pl-stars" style="direction:rtl;text-align:center;margin:0 0 18px 0;">${[5, 4, 3, 2, 1].map(starIn).join('')}</div>
              <textarea name="c" rows="3" placeholder="A line on fit, feel or washing (optional)" style="width:100%;box-sizing:border-box;border:1px solid ${C.hair};background:${C.page};padding:12px;font-family:${F};font-size:14px;line-height:1.6;color:${C.ink};margin:0 0 16px 0;border-radius:2px;-webkit-appearance:none;"></textarea>
              <div style="text-align:center;"><input type="submit" value="Send review" style="background:${C.ink};color:#FFFFFF;border:0;border-radius:2px;-webkit-appearance:none;padding:15px 28px;font-family:${F};font-size:14px;font-weight:600;cursor:pointer;" /></div>
            </form>
          </div>`;

  // Fallback (Gmail, Outlook, everyone else): five star links — one tap
  // records the rating and opens a page where a note can be added.
  const starLink = (n) =>
    `<td style="text-align:center;"><a href="${linkBase}&r=${n}" style="display:inline-block;font-family:${F};font-size:36px;line-height:48px;min-width:48px;color:${C.ink};text-decoration:none;">&#9734;</a></td>`;
  const fallback = `
          <div class="pl-fallback">
            <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 8px 0;"><tr>${[1, 2, 3, 4, 5].map(starLink).join('')}</tr></table>
            <div style="${small}text-align:center;">Tap a star. You can add a note on the next page.</div>
          </div>`;

  // Gate + stylesheet, skipped by Outlook's Word engine via the !mso
  // conditional. Clients that keep both the checkbox and the stylesheet
  // (the Apple Mail family) reveal the form and hide the links.
  const reviewModule = `
      <!--[if !mso]><!-->
      <input type="checkbox" id="pl-gate" checked style="display:none;max-height:0;visibility:hidden;" />
      <style>
        #pl-gate:checked ~ table .pl-kinetic { display:block !important; }
        #pl-gate:checked ~ table .pl-fallback { display:none !important; }
        .pl-stars input:checked ~ label { color:${C.ink} !important; }
        .pl-stars label:hover, .pl-stars label:hover ~ label { color:${C.ink} !important; }
      </style>
      <!--<![endif]-->
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 32px 0;"><tr>
        <td style="background:${C.card};padding:28px 24px;">
          <div style="${label}text-align:center;margin:0 0 14px 0;">Rate your kit</div>
${kinetic}
${fallback}
        </td>
      </tr></table>`;

  const html = layout(`
      ${heading('How&rsquo;s the kit riding?')}
      ${p(`Hi ${greeting}. You&rsquo;ve had a couple of weeks in it now, long enough to know how it fits, feels and washes. Tell us in thirty seconds.`, 28)}
      ${reviewModule}
      ${p('We read every one, and they shape the next production run.', 0)}
  `, {
    preheader: 'Two weeks in: tap a star to rate your kit.',
    footnote: 'You&rsquo;re getting this because you ordered from protonlab.cc. Reply &ldquo;unsubscribe&rdquo; to stop emails like this.',
  });

  const text = `Hi ${greeting}. You've had a couple of weeks in your kit now, long enough to know how it fits, feels and washes. Tell us in thirty seconds - rate your kit here:

${linkBase}

We read every one, and they shape the next production run.

You're getting this because you ordered from protonlab.cc. Reply "unsubscribe" to stop emails like this.

Proton Lab (order ${orderRef})
protonlab.cc · instagram.com/protonlabcc`;

  return { subject: 'Two weeks in: how’s the kit riding?', html, text };
}
