// config/vouchers.js
// Single-use order vouchers for bank-transfer club shops. A code takes
// `amount` (pence) off the whole order — kit and postage — and the rider pays
// the rest by bank transfer; an order the voucher covers in full is paid at
// once. The order keeps its FULL value as revenue (`amount`); the voucher part
// is recorded as `voucherAmount` and collected from the sponsor on one invoice.
// A code counts as used while any non-cancelled bank order carries it
// (lib/vouchers.js), so cancelling an order frees its code again.
// Codes are compared case-insensitively, ignoring spaces.
//
// TAAP Racing (2026-11-29): seven £300 rider vouchers, one per named rider,
// paid by the sponsor on one £2,100 invoice. Window closes 11 Dec 2026 (moved from 6 Dec on 2026-11-30).
// Easy-to-read name codes by Elijah's choice (security is not a concern);
// each still works once.

export const VOUCHERS = {
  'taap-racing': {
    amount: 30000,
    label: 'Team voucher',
    codes: [
      'TAAP-CAM300', // Cam
      'TAAP-BEN300', // Ben
      'TAAP-HARVEY300', // Harvey
      'TAAP-ASH300', // Ash
      'TAAP-MATT300', // Matt
      'TAAP-OLLIE300', // Ollie
      'TAAP-ADAM300', // Adam
    ],
  },
};
