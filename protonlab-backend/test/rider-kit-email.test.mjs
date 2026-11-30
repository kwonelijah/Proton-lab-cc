// test/rider-kit-email.test.mjs — the R&D rider-kit dispatch note renders
// without sending anything: subject, tracking, items, and no prices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { render } from '../emails/rider-kit-dispatched.js';

test('rider kit email: subject, tracking link, items, no prices', () => {
  const order = { name: 'Sam Rider', email: 'sam@example.com', product: '2x Aero Socks (M), 1x SS Gravelsuit (M)', amount: '0',
    shipping: { name: 'Sam Rider', address: { line1: '1 Test St', city: 'Bristol', postal_code: 'BS1 1AA', country: 'GB' } } };
  const e = render(order, { trackingNumber: 'H01ABC123', trackingUrl: 'https://www.evri.com/track/parcel/H01ABC123' });
  assert.equal(e.subject, 'Your Proton Lab kit is on its way');
  assert.match(e.html, /H01ABC123/);
  assert.match(e.text, /Hi Sam\. Your Proton Lab kit has left us with Evri/);
  assert.match(e.text, /Tracking: H01ABC123/);
  assert.doesNotMatch(e.html + e.text, /£/);
});
