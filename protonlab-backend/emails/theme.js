// emails/theme.js — Proton Lab email design system, v2 (29 Nov 2026).
// Same document system as the v2 invoice, pricelist and sizing guide:
//  - one typeface (Montserrat where the client loads web fonts: Apple Mail,
//    iOS Mail; Helvetica/Arial elsewhere). No serif.
//  - warm paper canvas #F5F4F0, ink #0A0A0A, greys from the design system
//  - logo top-left, no black footer band, no separator rules: spacing does
//    the grouping
//  - the one fact the reader opened the email for sits in a key-facts row
//    straight under the heading (like the invoice's summary strip)
//  - one primary action per email, sentence-case label, 48px tall
//  - figures right-aligned and tabular
// All styles inline except the font link and the review form's gated CSS.

export const C = {
  page: '#F5F4F0',
  card: '#FFFFFF',
  panel: '#ECEBE6',
  ink: '#0A0A0A',
  body: '#1A1A1A',
  data: '#3A3A38',
  muted: '#6E6E6E',
  hair: '#C9C9C9',
};

export const F = "'Montserrat',Helvetica,Arial,sans-serif";
const NUM = 'font-variant-numeric:tabular-nums lining-nums;';

export const label = `font-family:${F};font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:${C.muted};`;
export const body = `font-family:${F};font-size:15px;line-height:1.6;color:${C.body};`;
export const small = `font-family:${F};font-size:12px;line-height:1.6;color:${C.muted};`;

export function heading(title) {
  return `<h1 style="font-family:${F};font-weight:700;font-size:28px;line-height:1.15;letter-spacing:-0.02em;color:${C.ink};margin:0 0 16px 0;">${title}</h1>`;
}

export function p(html, gap = 16) {
  return `<p style="${body}margin:0 0 ${gap}px 0;">${html}</p>`;
}

export function space(px) {
  return `<div style="height:${px}px;line-height:${px}px;font-size:1px;">&nbsp;</div>`;
}

// Key facts: up to three label/value pairs side by side; the last one can be
// emphasised (e.g. the total). Stacks naturally on narrow screens because each
// cell is a fixed share of 100%.
export function facts(items) {
  const list = items.filter(Boolean);
  const w = Math.floor(100 / list.length);
  const cells = list.map((f, i) => `
          <td style="width:${w}%;vertical-align:top;padding:0 ${i < list.length - 1 ? 12 : 0}px 0 0;">
            <div style="${label}margin:0 0 6px 0;">${f.label}</div>
            <div style="font-family:${F};font-size:${f.big ? 22 : 15}px;line-height:1.3;font-weight:${f.big ? 700 : 600};letter-spacing:${f.big ? '-0.01em' : '0'};color:${C.ink};${NUM}">${f.value}</div>
          </td>`).join('');
  return `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 36px 0;"><tr>${cells}
      </tr></table>`;
}

export function sectionTitle(t) {
  return `<div style="${label}margin:0 0 12px 0;">${t}</div>`;
}

// Item rows: product name, size/qty underneath, optional right-hand figure.
export function itemRows(order) {
  const items = Array.isArray(order.lineItems) && order.lineItems.length
    ? order.lineItems
    : [{ name: order.product || 'Your order' }];
  return `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 8px 0;">${items.map((i) => {
        const meta = [i.size && `Size ${i.size}`, i.colour, `Qty ${i.qty || 1}`].filter(Boolean).join(' &middot; ');
        return `
        <tr><td style="padding:0 0 14px 0;vertical-align:top;">
          <div style="font-family:${F};font-size:15px;font-weight:600;line-height:1.35;color:${C.ink};">${i.name || i.handle || 'Item'}</div>
          <div style="font-family:${F};font-size:13px;line-height:1.5;color:${C.muted};${NUM}">${meta}</div>
        </td></tr>`;
      }).join('')}
      </table>`;
}

// Money rows: right-aligned tabular figures; the final row bold and larger.
export function money(rows) {
  const list = rows.filter(Boolean);
  return `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 36px 0;">${list.map((r) => `
        <tr>
          <td style="font-family:${F};font-size:${r.total ? 15 : 14}px;font-weight:${r.total ? 700 : 500};color:${r.total ? C.ink : C.data};padding:${r.total ? '10px' : '3px'} 0 3px 0;">${r.label}</td>
          <td style="font-family:${F};font-size:${r.total ? 18 : 14}px;font-weight:${r.total ? 700 : 500};color:${r.total ? C.ink : C.data};padding:${r.total ? '10px' : '3px'} 0 3px 0;text-align:right;white-space:nowrap;${NUM}">${r.value}</td>
        </tr>`).join('')}
      </table>`;
}

// Address / plain block under a section title.
export function block(title, html) {
  return `${sectionTitle(title)}<div style="${body}margin:0 0 36px 0;">${html}</div>`;
}

export function button(text, href, align = 'left') {
  return `
      <table role="presentation" align="${align}" style="border-collapse:collapse;margin:0 0 36px 0;"><tr>
        <td style="background:${C.ink};border-radius:2px;">
          <a href="${href}" style="display:inline-block;padding:15px 28px;font-family:${F};font-size:14px;font-weight:600;line-height:18px;color:#FFFFFF;text-decoration:none;">${text}</a>
        </td>
      </tr></table>`;
}

// A discount / survey code, ticket-style on a quiet panel.
export function codePanel(code, caption) {
  return `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 28px 0;"><tr>
        <td style="background:${C.card};padding:26px 24px;">
          <div style="${label}margin:0 0 10px 0;">Your code</div>
          <div style="font-family:${F};font-size:30px;font-weight:700;letter-spacing:0.12em;color:${C.ink};line-height:1.1;">${code}</div>
          ${caption ? `<div style="${small}margin:10px 0 0 0;">${caption}</div>` : ''}
        </td>
      </tr></table>`;
}

// preheader: the grey preview line inbox lists show after the subject.
export function layout(content, { preheader = '', footnote = '' } = {}) {
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only">
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet">
</head>
<body style="margin:0;padding:0;background:${C.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${preheader}&#8199;&#65279;&#847;&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" style="width:100%;border-collapse:collapse;background:${C.page};"><tr><td align="center" style="padding:0;">
  <table role="presentation" style="width:100%;max-width:600px;border-collapse:collapse;"><tr><td style="padding:36px 28px 8px 28px;">
    <a href="https://protonlab.cc" style="display:inline-block;"><img src="https://protonlab.cc/email/logo-black.png" alt="Proton Lab" width="150" style="display:block;width:150px;height:auto;border:0;"></a>
    ${space(44)}
${content}
    ${space(8)}
    ${footnote ? `<p style="${small}margin:0 0 20px 0;">${footnote}</p>` : ''}
    <p style="${small}margin:0 0 36px 0;">
      Proton Lab &middot; <a href="https://protonlab.cc" style="color:${C.muted};">protonlab.cc</a> &middot; <a href="https://www.instagram.com/protonlabcc/" style="color:${C.muted};">Instagram</a>
    </p>
  </td></tr></table>
</td></tr></table>
</body></html>`;
}

// ── Compatibility names ──────────────────────────────────────────────────────
// Older call sites (lib/email.js internal notes, lib/weekly-summary.js) use
// these names; they render in the v2 style.
export const COLORS = { black: C.ink, white: C.page, grey: C.muted, mid: C.hair, light: '#E2E1DC' };
export const FONTS = { display: F, body: F };
export const eyebrowStyle = label;
export const bodyStyle = body;
export const subduedStyle = `font-family:${F};font-size:14px;line-height:1.6;color:${C.muted};`;

// Label/value rows, no rules: label left, value right column.
export function detailTable(rows) {
  const list = rows.filter(Boolean);
  return `
      <table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 32px 0;">${list.map((r) => `
        <tr>
          <td style="${label}padding:7px 16px 7px 0;width:38%;vertical-align:top;line-height:1.9;">${r.label}</td>
          <td style="font-family:${F};font-size:14px;line-height:1.6;color:${C.ink};font-weight:${r.bold ? 700 : 500};padding:7px 0;vertical-align:top;font-variant-numeric:tabular-nums lining-nums;">${r.value}</td>
        </tr>`).join('')}
      </table>`;
}

// Spacing does the grouping now; kept so old call sites still work.
export function divider() {
  return space(8);
}

// Value-only helpers used by the v2 templates.
export function sym(currency) {
  return currencySymbol(currency);
}
export function address(shipping) {
  return formatShipping(shipping)?.html || null;
}
export function clubOf(order) {
  return order.club && order.club !== 'N/A' ? String(order.club).trim() : null;
}
export function shortDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Shared order formatters ─────────────────────────────────────────────────

// Formats a Stripe `shipping` object into address lines. Returns null if no
// address was collected, so callers can omit the delivery block entirely.
export function formatShipping(shipping) {
  if (!shipping || !shipping.address) return null;
  const a = shipping.address;
  const lines = [
    shipping.name,
    a.line1,
    a.line2,
    [a.postal_code, a.city].filter(Boolean).join(' '),
    a.state,
    a.country,
  ].filter(Boolean);
  if (lines.length === 0) return null;
  return { html: lines.join('<br>'), text: lines.join('\n') };
}

// Renders order line items with their sizes: "SS Race Jersey — Size M × 2".
// Falls back to the plain product-names string if no line-item data is present.
export function formatItems(order) {
  const items = Array.isArray(order.lineItems) ? order.lineItems : [];
  if (items.length === 0) {
    const fallback = order.product || 'your order';
    return { html: fallback, text: fallback };
  }
  const line = (i) => {
    const name = i.name || i.handle || 'Item';
    const parts = [];
    if (i.size) parts.push(`Size ${i.size}`);
    if (i.qty && i.qty > 1) parts.push(`× ${i.qty}`);
    return parts.length ? `${name} — ${parts.join(' ')}` : name;
  };
  return {
    html: items.map(line).join('<br>'),
    text: items.map(line).join('\n'),
  };
}

// First name for greetings, or "there" when no usable name was collected.
export function firstName(order) {
  return order.name && order.name !== 'N/A' ? order.name.split(' ')[0] : 'there';
}

// dd Month yyyy in en-GB, matching the site's editorial date style.
export function formatDate(iso) {
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// £ for GBP orders, € for EUR — order.currency comes from Stripe via the
// webhook, so amounts and symbol always agree.
export function currencySymbol(currency) {
  return String(currency || 'GBP').toUpperCase() === 'EUR' ? '€' : '£';
}
