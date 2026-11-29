// emails/womens-survey-code.js
// Women's kit survey thank-you — sent by api/womens-survey.js with the
// respondent's unique single-use 20% code. The code only travels by email,
// which is what proves the address is real. Mirrors welcome.js.
// Codes never expire (the women's range lands next year).

import { layout, heading, p, button, codePanel } from './theme.js';

// ─── Personal note — edit freely ─────────────────────────────────────────────
// Shown in its own paragraph after the intro, before the code. Leave as ''
// to hide it entirely.
const PERSONAL_NOTE = '';
// ─────────────────────────────────────────────────────────────────────────────

// inDraw: whether the respondent stayed on the women's-line mailing list —
// the giveaway is drawn from that list, so opted-out respondents get the
// code without the draw sentence.
export function render({ code, inDraw = true }) {
  const drawText = 'You’re also in the draw for one of three full sets from the finished range, as long as you stay on the women’s line mailing list.';

  const html = layout(`
      ${heading('Thanks for shaping the women&rsquo;s range')}
      ${p('Your answers go straight into the fit, fabric and design decisions for our first women&rsquo;s range. We&rsquo;ll keep you posted as it comes together.', PERSONAL_NOTE ? 16 : 28)}
      ${PERSONAL_NOTE ? p(PERSONAL_NOTE, 28) : ''}
      ${codePanel(code, 'One use. Never expires, so you can save it for the women&rsquo;s range.')}
      ${inDraw ? p(drawText, 32) : ''}
      ${button('Shop the range', 'https://protonlab.cc/shop')}
  `, {
    preheader: `Your 20% code: ${code}`,
    footnote: 'Not valid on club kit. You&rsquo;re getting this because you filled in the women&rsquo;s kit survey at protonlab.cc. We&rsquo;ll only send women&rsquo;s-line updates if you asked for them. Reply &ldquo;unsubscribe&rdquo; any time.',
  });

  const text = `Your answers go straight into the fit, fabric and design decisions for our first women's range. We'll keep you posted as it comes together.
${PERSONAL_NOTE ? `\n${PERSONAL_NOTE}\n` : ''}
Your 20% code: ${code}
One use. Never expires, so you can save it for the women's range.
${inDraw ? `\n${drawText.replace(/’/g, "'")}\n` : ''}
Shop the range: https://protonlab.cc/shop

Not valid on club kit. You're getting this because you filled in the women's kit survey at protonlab.cc. We'll only send women's-line updates if you asked for them. Reply "unsubscribe" any time.

Proton Lab
protonlab.cc · instagram.com/protonlabcc`;

  return { subject: 'Your 20% code, and thank you', html, text };
}
