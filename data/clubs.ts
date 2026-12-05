export interface ClubProduct {
  name: string
  handle: string
  // handle must match a catalogue product (it keys the size/description lookup
  // and the Stripe price) — unless catalogHandle points at the catalogue
  // product instead, e.g. for colourway variants or renamed club products.
  catalogHandle?: string
  // Colourway/trim note — appended to the size at add-to-cart so it survives
  // into Stripe metadata and the order emails.
  variant?: string
  // Shop-page section the product is listed under.
  category: 'top' | 'lower' | 'accessories' | 'running'
  // Hide the catalogue product's general photos on this club PDP (club design renders only).
  hideCatalogImages?: boolean
  // Required build choices shown above the sizes, e.g.
  // [{ label: 'Team', values: ['Elite', 'Dev'] }]. Each chosen value is
  // recorded on the size ("Men's M — Elite — Long +2cm"), so one product page
  // can take orders for designs the factory makes as separate lines. List
  // the images in the order the gallery should show them.
  options?: { label: string; values: string[] }[]
  price: string
  image: string
  customImages?: string[]
}

export interface Club {
  handle: string
  name: string
  password: string
  // Extra passwords the gate also accepts (all compared case-insensitively).
  // The dashboard's access box only shows `password`.
  altPasswords?: string[]
  tagline: string
  // Current order window (ISO dates, inclusive). The dashboard's Club Shops
  // tab reads these via the backend (?action=clubs) and seeds the club's
  // order window from them — update when a shop opens or its dates change.
  windowStart?: string
  windowEnd?: string
  // Delivery mode — ask the club when setting the shop up; set at most one.
  // Both flags are display only: the backend decides for real, so the handle
  // must ALSO be in the matching list in protonlab-backend/config/shipping.js
  // or checkout will still charge postage (`npm run audit:stripe` checks).
  //   centralDelivery  — every order ships in one consignment to the club's
  //                      own distributor: no delivery charge, no address
  //                      (CLUB_DELIVERY_CLUBS).
  //   collectionOption — the member chooses in the cart between standard
  //                      posted delivery and free "Collection from committee"
  //                      (COLLECTION_OPTION_CLUBS).
  //   neither          — every order is posted at the normal rates.
  centralDelivery?: boolean
  collectionOption?: boolean
  // Payment mode — independent of the delivery mode above. `bankTransfer`
  // shops take no card payment: the basket collects the member's details on
  // the site and posts to the backend's api/bank-transfer-order.js, which
  // records the order and emails Proton Lab's account details with a unique
  // payment reference; Elijah ticks the order paid on the dashboard. Display
  // only here too — the handle must ALSO be in BANK_TRANSFER_CLUBS in
  // protonlab-backend/config/shipping.js (`npm run audit:stripe` checks).
  bankTransfer?: boolean
  // Every fitted garment is ordered in this fit: the Men's / Women's choice
  // is hidden and the fit is still recorded on the size for the dashboard.
  fixedFit?: "Men's" | "Women's"
  // £ off per voucher code (bank-transfer shops only). The codes and their
  // single-use tracking live in the backend (config/vouchers.js); this flag
  // only shows the voucher field in the basket.
  voucherAmount?: number
  products: ClubProduct[]
}

export const clubs: Club[] = [
  {
    handle: 'edinburgh-bike-fitting-club',
    name: 'Edinburgh Bike Fitting Club',
    password: 'EBFSHOP',
    tagline: 'Order window closes **Sunday 18th October**.\nDelivery expected end of November.',
    windowStart: '2026-10-05',
    windowEnd: '2026-10-18',
    products: [
      { name: 'SS Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£95.00',
        image: '/images/clubs/edinburgh-bike-fitting-club/ebfshop-ss-race-jersey-front.jpg',
        customImages: ['/images/clubs/edinburgh-bike-fitting-club/ebfshop-ss-race-jersey-back.jpg'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£110.00',
        image: '/images/clubs/edinburgh-bike-fitting-club/ebfshop-winter-jacket-front.jpg',
        customImages: ['/images/clubs/edinburgh-bike-fitting-club/ebfshop-winter-jacket-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£55.00',
        image: '/images/clubs/edinburgh-bike-fitting-club/ebfshop-summer-gilet-front.jpg',
        customImages: ['/images/clubs/edinburgh-bike-fitting-club/ebfshop-summer-gilet-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£90.00',
        image: '/images/clubs/edinburgh-bike-fitting-club/ebfshop-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/edinburgh-bike-fitting-club/ebfshop-training-bib-shorts-back.jpg'] },
      { name: 'Training Bib Tights', handle: 'training-bib-tights', category: 'lower', price: '£120.00',
        image: '/images/clubs/edinburgh-bike-fitting-club/ebfshop-training-bib-tights-front.jpg',
        customImages: ['/images/clubs/edinburgh-bike-fitting-club/ebfshop-training-bib-tights-back.jpg'] },
    ],
  },
  {
    handle: 'ucl-cycling',
    name: 'UCL Cycling',
    password: 'UCLSHOP',
    centralDelivery: true,
    tagline: 'All prices include the 10% university discount.\nOrder window open **Wednesday 21st October – Wednesday 28th October**.\nDelivery expected end of November.',
    windowStart: '2026-10-21',
    windowEnd: '2026-10-28',
    products: [
      { name: 'Club Jersey', handle: 'ss-club-jersey', category: 'top', price: '£45.00',
        image: '/images/clubs/ucl-cycling/ucl-ss-club-jersey-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-ss-club-jersey-back.jpg'] },
      { name: 'Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£86.00',
        image: '/images/clubs/ucl-cycling/ucl-ss-race-jersey-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-ss-race-jersey-back.jpg'] },
      { name: 'Club Bib Shorts', handle: 'club-bib-shorts', category: 'lower', price: '£59.00',
        image: '/images/clubs/ucl-cycling/ucl-club-bib-shorts-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-club-bib-shorts-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£81.00',
        image: '/images/clubs/ucl-cycling/ucl-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-training-bib-shorts-back.jpg'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£126.00',
        image: '/images/clubs/ucl-cycling/ucl-ss-roadsuit-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-ss-roadsuit-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet-purple-trim', category: 'top',
        catalogHandle: 'summer-gilet', price: '£50.00',
        image: '/images/clubs/ucl-cycling/ucl-summer-gilet-purple-trim-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-summer-gilet-purple-trim-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/ucl-cycling/ucl-ls-fleece-jersey-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-ls-fleece-jersey-back.jpg'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£99.00',
        image: '/images/clubs/ucl-cycling/ucl-winter-jacket-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-winter-jacket-back.jpg'] },
      { name: 'Bib Tights', handle: 'training-bib-tights', category: 'lower', price: '£108.00',
        image: '/images/clubs/ucl-cycling/ucl-training-bib-tights-front.jpg' },
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£18.00',
        image: '/images/clubs/ucl-cycling/ucl-aero-socks-front.jpg' },
      { name: 'Mesh Mitts', handle: 'training-mitts', category: 'accessories', price: '£18.00',
        image: '/images/clubs/ucl-cycling/ucl-training-mitts-front.jpg',
        customImages: ['/images/clubs/ucl-cycling/ucl-training-mitts-back.jpg'] },
      { name: 'Arm Warmers', handle: 'arm-warmers', category: 'accessories', price: '£18.00',
        image: '/images/clubs/ucl-cycling/ucl-arm-warmers-front.jpg' },
      { name: 'White Cycling Socks', handle: 'white-cycling-socks', category: 'accessories',
        catalogHandle: 'white-cotton-socks', price: '£10.80',
        image: '/images/products/white-cotton-socks/white-cotton-socks1.jpg' },
    ],
  },
  {
    handle: 'swansea-university-road-team',
    name: 'Swansea University Road Team',
    password: 'SURT',
    collectionOption: true,
    tagline: 'All prices include the 10% university discount.\nOrder window closes **Wednesday 28th October**.\nDelivery expected end of November.\nFree collection from the committee, or standard delivery to your door — choose in your basket.',
    windowStart: '2026-10-14',
    windowEnd: '2026-10-28',
    products: [
      { name: 'Club Jersey', handle: 'ss-club-jersey', category: 'top', price: '£45.00',
        image: '/images/clubs/swansea-university-road-team/surt-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ss-training-jersey-back.jpg'] },
      { name: 'Training Jersey', handle: 'ss-training-jersey', category: 'top', price: '£63.00',
        image: '/images/clubs/swansea-university-road-team/surt-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ss-training-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/swansea-university-road-team/surt-ls-fleece-jersey-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ls-fleece-jersey-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£50.00',
        image: '/images/clubs/swansea-university-road-team/surt-summer-gilet-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-summer-gilet-back.jpg'] },
      { name: 'Running Tee', handle: 'ss-running-tee', category: 'running', price: '£27.00',
        image: '/images/clubs/swansea-university-road-team/surt-ss-running-tee-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ss-running-tee-back.jpg'] },
      { name: 'Club Bib Shorts', handle: 'club-bib-shorts', category: 'lower', price: '£59.00',
        image: '/images/clubs/swansea-university-road-team/surt-club-bib-shorts-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-club-bib-shorts-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£81.00',
        image: '/images/clubs/swansea-university-road-team/surt-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-training-bib-shorts-back.jpg'] },
      { name: 'SS Trisuit', handle: 'ss-trisuit', category: 'lower', hideCatalogImages: true, price: '£135.00',
        image: '/images/clubs/swansea-university-road-team/surt-ss-roadsuit-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ss-roadsuit-back.jpg'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£126.00',
        image: '/images/clubs/swansea-university-road-team/surt-ss-roadsuit-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-ss-roadsuit-back.jpg'] },
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£18.00',
        image: '/images/clubs/swansea-university-road-team/surt-aero-socks-front.jpg' },
      { name: 'Arm Warmers', handle: 'arm-warmers', category: 'accessories', hideCatalogImages: true, price: '£18.00',
        image: '/images/clubs/swansea-university-road-team/surt-arm-warmers-front.jpg' },
      { name: 'White Cycling Socks', handle: 'white-cycling-socks', category: 'accessories',
        catalogHandle: 'white-cotton-socks', price: '£10.80',
        image: '/images/products/white-cotton-socks/white-cotton-socks1.jpg' },
      { name: 'Buff', handle: 'buff', category: 'accessories', price: '£9.00',
        image: '/images/clubs/swansea-university-road-team/surt-buff-front.jpg',
        customImages: ['/images/clubs/swansea-university-road-team/surt-buff-back.jpg'] },
    ],
  },
  {
    handle: 'university-of-bristol-cycling-club',
    name: 'University of Bristol Cycling Club',
    password: 'BRISTOL',
    centralDelivery: true,
    tagline: 'All prices include the 10% university discount.\nOrder window open **Tuesday 6th October – Thursday 22nd October** (closes midnight).\nDelivery expected end of November.',
    windowStart: '2026-10-06',
    windowEnd: '2026-10-22',
    products: [
      { name: 'SS Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£86.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-back.jpg'] },
      { name: 'SS Training Jersey', handle: 'ss-training-jersey', category: 'top', price: '£63.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-back.jpg'] },
      { name: 'SS Club Jersey', handle: 'ss-club-jersey', category: 'top', price: '£45.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-ss-training-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-ls-fleece-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-ls-fleece-jersey-back.jpg'] },
      { name: 'LS MTB Jersey', handle: 'mtb-jersey', category: 'top', hideCatalogImages: true, price: '£31.50',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-mtb-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-mtb-jersey-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£50.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-summer-gilet-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-summer-gilet-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£81.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-training-bib-shorts-back.jpg'] },
      { name: 'Club Bib Shorts', handle: 'club-bib-shorts', category: 'lower', price: '£59.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-club-bib-shorts-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-club-bib-shorts-back.jpg'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£126.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-ss-roadsuit-front.jpg',
        customImages: ['/images/clubs/university-of-bristol-cycling-club/uobcc-ss-roadsuit-back.jpg'] },
      { name: 'Arm Warmers', handle: 'arm-warmers', category: 'accessories', price: '£18.00',
        image: '/images/clubs/university-of-bristol-cycling-club/uobcc-arm-warmers-front.jpg' },
      { name: 'White Cycling Socks', handle: 'white-cycling-socks', category: 'accessories',
        catalogHandle: 'white-cotton-socks', price: '£10.80',
        image: '/images/products/white-cotton-socks/white-cotton-socks1.jpg' },
    ],
  },
  {
    handle: 'university-of-bath-cycling-club',
    name: 'University of Bath Cycling Club',
    password: 'bath',
    altPasswords: ['uptheUOBCC2026'],
    centralDelivery: true,
    tagline: 'All prices include the 10% university discount.\nOrder window open **Monday 5th October – Sunday 18th October** (closes midnight).\nDelivery expected late November.',
    windowStart: '2026-10-05',
    windowEnd: '2026-10-18',
    products: [
      { name: 'SS Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£86.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-ss-race-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-ss-race-jersey-back.jpg'] },
      { name: 'SS Club Jersey', handle: 'ss-club-jersey', category: 'top', price: '£45.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-ss-club-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-ss-club-jersey-back.jpg?v=2'] },
      { name: 'LS MTB Jersey', handle: 'mtb-jersey', category: 'top', hideCatalogImages: true, price: '£31.50',
        image: '/images/clubs/university-of-bath-cycling-club/bath-mtb-jersey-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-mtb-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-ls-fleece-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-ls-fleece-jersey-back.jpg'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£99.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-winter-jacket-front.jpg?v=2',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-winter-jacket-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£50.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-summer-gilet-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-summer-gilet-back.jpg'] },
      // Two colourways of the training bib short. Elijah's call (2026-10-05):
      // the flat strap artwork looked odd, so the black pair shows the
      // catalogue photo (as on the Bristol product); there is no white
      // catalogue photo, so the white pair keeps its club render and the
      // catalogue photo follows it in the gallery.
      { name: 'White Training Bib Shorts', handle: 'white-training-bib-shorts', category: 'lower',
        catalogHandle: 'training-bib-shorts', variant: 'White', price: '£81.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-white-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-white-training-bib-shorts-back.jpg'] },
      { name: 'Black Training Bib Shorts', handle: 'black-training-bib-shorts', category: 'lower',
        catalogHandle: 'training-bib-shorts', variant: 'Black', price: '£81.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-black-training-bib-shorts-front.jpg?v=2',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-black-training-bib-shorts-back.jpg?v=2'] },
      { name: 'Training Bib Tights', handle: 'training-bib-tights', category: 'lower', price: '£108.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-training-bib-tights-front.jpg?v=2',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-training-bib-tights-back.jpg'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£126.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-ss-roadsuit-front.jpg?v=2',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-ss-roadsuit-back.jpg?v=2'] },
      { name: 'LS Speedsuit', handle: 'ls-speedsuit', category: 'lower', price: '£153.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-ls-speedsuit-front.jpg',
        customImages: ['/images/clubs/university-of-bath-cycling-club/bath-ls-speedsuit-back.jpg'] },
      // Standard (undesigned) accessories: catalogue photo where one exists,
      // the blank placeholder otherwise. Image URLs match products.ts exactly
      // so the gallery doesn't repeat them.
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£18.00',
        image: '/images/clubs/university-of-bath-cycling-club/bath-aero-socks-front.jpg' },
      { name: 'Arm Warmers', handle: 'arm-warmers', category: 'accessories', price: '£18.00',
        image: '/images/products/arm-warmers/arm-warmers1.jpg' },
      { name: 'Leg Warmers', handle: 'leg-warmers', category: 'accessories', price: '£27.00',
        image: '/images/products/leg-warmers/leg-warmers1.jpg?v=3' },
      { name: 'Aero Arm Warmers', handle: 'aero-arm-warmers', category: 'accessories', price: '£22.50',
        image: '/images/products/aero-arm-warmers/aero-arm-warmers1.jpg?v=3' },
      { name: 'Aero Leg Warmers', handle: 'aero-leg-warmers', category: 'accessories', price: '£31.50',
        image: '/images/products/aero-leg-warmers/aero-leg-warmers1.jpg' },
      { name: 'White Cycling Socks', handle: 'white-cycling-socks', category: 'accessories',
        catalogHandle: 'white-cotton-socks', price: '£10.80',
        image: '/images/products/white-cotton-socks/white-cotton-socks1.jpg' },
    ],
  },
  {
    handle: 'edinburgh-university-cycling-club',
    name: 'Edinburgh University Cycling Club',
    password: 'EDINBURGH',
    tagline: 'All prices include the 10% university discount.\nOrder window open **Monday 12th October – Friday 30th October**.\nDelivery expected end of November.',
    windowStart: '2026-10-12',
    windowEnd: '2026-10-30',
    products: [
      { name: 'SS Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£86.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-ss-race-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-ss-race-jersey-back.jpg'] },
      { name: 'SS Club Jersey', handle: 'ss-club-jersey', category: 'top', price: '£45.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-ss-club-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-ss-club-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-ls-thermal-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-ls-thermal-jersey-back.jpg'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£99.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-ls-thermal-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-ls-thermal-jersey-back.jpg'] },
      { name: 'MTB Jersey', handle: 'mtb-jersey', category: 'top', price: '£32.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-mtb-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-mtb-jersey-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£50.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-summer-gilet-red-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-summer-gilet-red-back.jpg?v=2'] },
      { name: 'Club Bib Shorts', handle: 'club-bib-shorts', category: 'lower', price: '£59.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-club-bib-shorts-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-club-bib-shorts-back.jpg?v=2'] },
      { name: 'Navy Training Bib Shorts', handle: 'training-bib-shorts-navy', category: 'lower',
        catalogHandle: 'training-bib-shorts', variant: 'Navy', price: '£81.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-training-bib-shorts-navy-front.jpg?v=2',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-training-bib-shorts-navy-back.jpg?v=2'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£126.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-ss-roadsuit-navy-front.jpg',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-ss-roadsuit-navy-back.jpg'] },
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£18.00',
        image: '/images/clubs/edinburgh-university-cycling-club/eucc-aero-socks-front.jpg',
        customImages: ['/images/clubs/edinburgh-university-cycling-club/eucc-aero-socks-back.jpg'] },
    ],
  },
  {
    handle: 'cardiff-met-cycling-club',
    name: 'Cardiff Met Cycling Club',
    password: 'cardiffmet',
    centralDelivery: true,
    tagline: 'All prices include the 10% university discount.\nOrder window open **Wednesday 4th November – Sunday 22nd November**.\nDelivery expected late December.',
    windowStart: '2026-11-04',
    windowEnd: '2026-11-22',
    products: [
      { name: 'SS Training Jersey', handle: 'ss-training-jersey', category: 'top', price: '£63.00',
        image: '/images/clubs/cardiff-met-cycling-club/cardiffmet-ss-training-jersey-front.jpg',
        customImages: ['/images/clubs/cardiff-met-cycling-club/cardiffmet-ss-training-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£81.00',
        image: '/images/clubs/cardiff-met-cycling-club/cardiffmet-ls-fleece-jersey-front.jpg',
        customImages: ['/images/clubs/cardiff-met-cycling-club/cardiffmet-ls-fleece-jersey-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£50.00',
        image: '/images/clubs/cardiff-met-cycling-club/cardiffmet-summer-gilet-front.jpg',
        customImages: ['/images/clubs/cardiff-met-cycling-club/cardiffmet-summer-gilet-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£81.00',
        image: '/images/clubs/cardiff-met-cycling-club/cardiffmet-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/cardiff-met-cycling-club/cardiffmet-training-bib-shorts-back.jpg'] },
    ],
  },
  {
    handle: 'aero-collective-race-team',
    name: 'Aero Collective Race Team',
    password: 'aeroclctv',
    // Sponsored team pricing. Paid by BANK TRANSFER (also in the backend's
    // BANK_TRANSFER_CLUBS) and posted to each rider at the standard rate (no
    // delivery flag). Order window and delivery estimate still to be arranged
    // (Elijah, 2026-11-10) — add windowStart/windowEnd and the tagline lines then.
    // The two champs skinsuits are the SS Roadsuit at +25% (catalogue product
    // ss-roadsuit-champs) with the design name carried on the size.
    bankTransfer: true,
    tagline: 'All prices are sponsored team pricing (please keep pricing confidential).\nPay by bank transfer — our account details and your payment reference arrive by email when you place your order.',
    products: [
      { name: 'SS Race Jersey', handle: 'ss-race-jersey', category: 'top', price: '£60.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ss-race-jersey-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ss-race-jersey-back.jpg'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£65.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ls-fleece-jersey-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ls-fleece-jersey-back.jpg'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£80.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-winter-jacket-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-winter-jacket-back.jpg'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£35.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-summer-gilet-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-summer-gilet-back.jpg'] },
      // Catalogue Winter Gilet has no product photos (blank placeholder), so only the renders show.
      { name: 'Winter Gilet', handle: 'winter-gilet', category: 'top', hideCatalogImages: true, price: '£50.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-winter-gilet-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-winter-gilet-back.jpg'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£65.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-training-bib-shorts-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-training-bib-shorts-back.jpg'] },
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£90.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-back.jpg'] },
      { name: 'Jersey Champs Skinsuit', handle: 'ss-roadsuit-jersey-champs', catalogHandle: 'ss-roadsuit-champs', variant: 'Jersey Champs', category: 'lower',
        price: '£112.50',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-jersey-champs-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-jersey-champs-back.jpg'] },
      { name: 'British Champs Skinsuit', handle: 'ss-roadsuit-british-champs', catalogHandle: 'ss-roadsuit-champs', variant: 'British Champs', category: 'lower',
        price: '£112.50',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-british-champs-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ss-roadsuit-british-champs-back.jpg'] },
      { name: 'SS Aerosuit', handle: 'ss-aerosuit', category: 'lower', price: '£110.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ss-aerosuit-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ss-aerosuit-back.jpg'] },
      { name: 'LS Speedsuit', handle: 'ls-speedsuit', category: 'lower', price: '£120.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-ls-speedsuit-front.jpg',
        customImages: ['/images/clubs/aero-collective-race-team/aeroclctv-ls-speedsuit-back.jpg'] },
      { name: 'Aero Arm Warmers', handle: 'aero-arm-warmers', category: 'accessories', price: '£20.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-aero-arm-warmers-front.jpg' },
      { name: 'Aero Leg Warmers', handle: 'aero-leg-warmers', category: 'accessories', price: '£25.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-aero-leg-warmers-front.jpg' },
      { name: 'Aero Mitts', handle: 'aero-mitts', category: 'accessories', price: '£20.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-aero-mitts-front.jpg' },
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£15.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-aero-socks-front.jpg' },
      { name: 'Aero Overshoes', handle: 'aero-overshoes', category: 'accessories', price: '£25.00',
        image: '/images/clubs/aero-collective-race-team/aeroclctv-aero-overshoes-front.jpg' },
    ],
  },
  {
    handle: 'taap-racing',
    name: 'TAAP Racing',
    password: 'TAAP2026',
    // Sponsored team pricing in line with Aero Collective (Elijah, 2026-11-29).
    // Paid by BANK TRANSFER (also in the backend's BANK_TRANSFER_CLUBS) and
    // posted to each rider at the standard rate (no delivery flag). Every
    // fitted garment is men's fit; garments come in Elite and Dev designs,
    // recorded on the size ("Men's M — Elite") so the factory gets them as
    // separate lines; Training Bib Shorts and SS Training Jersey also take a
    // length. Seven £300 rider vouchers (backend config/vouchers.js) are paid
    // by the sponsor on one invoice; the orders still count at full value.
    bankTransfer: true,
    fixedFit: "Men's",
    voucherAmount: 300,
    windowStart: '2026-11-29',
    windowEnd: '2026-12-11',
    tagline: 'All prices are sponsored team pricing (please keep pricing confidential).\nOrder window closes **Friday 11th December**.\nDelivery expected mid January.\nPay by bank transfer — our account details and your payment reference arrive by email when you place your order.\nHave a team voucher? Enter it in your basket.',
    products: [
      { name: 'SS Roadsuit', handle: 'ss-roadsuit', category: 'lower', price: '£90.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-ss-roadsuit-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-ss-roadsuit-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-roadsuit-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-roadsuit-back.jpg?v=2'] },
      { name: 'SS Aerosuit', handle: 'ss-aerosuit', category: 'lower', price: '£110.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-ss-aerosuit-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-ss-aerosuit-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-aerosuit-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-aerosuit-back.jpg?v=2'] },
      { name: 'LS Speedsuit', handle: 'ls-speedsuit', category: 'lower', price: '£120.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-ls-speedsuit-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-ls-speedsuit-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ls-speedsuit-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ls-speedsuit-back.jpg?v=2'] },
      { name: 'Training Bib Shorts', handle: 'training-bib-shorts', category: 'lower', price: '£65.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }, { label: 'Length', values: ['Regular', 'Long +2cm'] }],
        image: '/images/clubs/taap-racing/taap-elite-training-bib-shorts-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-training-bib-shorts-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-training-bib-shorts-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-training-bib-shorts-back.jpg?v=2'] },
      // One design for both teams, so no Team choice.
      { name: 'Training Bib Tights', handle: 'training-bib-tights', category: 'lower', price: '£80.00',
        image: '/images/clubs/taap-racing/taap-training-bib-tights-front.jpg',
        customImages: ['/images/clubs/taap-racing/taap-training-bib-tights-back.jpg'] },
      { name: 'SS Training Jersey', handle: 'ss-training-jersey', category: 'top', price: '£45.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }, { label: 'Length', values: ['Regular', 'Long +2cm'] }],
        image: '/images/clubs/taap-racing/taap-elite-ss-training-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-ss-training-jersey-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-training-jersey-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ss-training-jersey-back.jpg?v=2'] },
      { name: 'LS Fleece Jersey', handle: 'ls-fleece-jersey', category: 'top', price: '£65.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-ls-fleece-jersey-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-ls-fleece-jersey-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ls-fleece-jersey-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-ls-fleece-jersey-back.jpg?v=2'] },
      { name: 'Winter Jacket', handle: 'winter-jacket', category: 'top', price: '£80.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-winter-jacket-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-winter-jacket-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-winter-jacket-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-winter-jacket-back.jpg?v=2'] },
      { name: 'Summer Gilet', handle: 'summer-gilet', category: 'top', price: '£35.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-summer-gilet-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-summer-gilet-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-summer-gilet-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-summer-gilet-back.jpg?v=2'] },
      // Catalogue Winter Gilet has no product photos (blank placeholder), so only the renders show.
      { name: 'Winter Gilet', handle: 'winter-gilet', category: 'top', hideCatalogImages: true, price: '£50.00',
        options: [{ label: 'Team', values: ['Elite', 'Dev'] }],
        image: '/images/clubs/taap-racing/taap-elite-winter-gilet-front.jpg?v=2',
        customImages: ['/images/clubs/taap-racing/taap-elite-winter-gilet-back.jpg?v=2', '/images/clubs/taap-racing/taap-dev-winter-gilet-front.jpg?v=2', '/images/clubs/taap-racing/taap-dev-winter-gilet-back.jpg?v=2'] },
      // Aero and standard warmers share one design render.
      { name: 'Aero Arm Warmers', handle: 'aero-arm-warmers', category: 'accessories', price: '£20.00',
        image: '/images/clubs/taap-racing/taap-aero-arm-warmers-front.jpg' },
      { name: 'Aero Leg Warmers', handle: 'aero-leg-warmers', category: 'accessories', price: '£25.00',
        image: '/images/clubs/taap-racing/taap-aero-leg-warmers-front.jpg' },
      { name: 'Arm Warmers', handle: 'arm-warmers', category: 'accessories', price: '£15.00',
        image: '/images/clubs/taap-racing/taap-aero-arm-warmers-front.jpg' },
      { name: 'Aero Socks', handle: 'aero-socks', category: 'accessories', price: '£15.00',
        image: '/images/clubs/taap-racing/taap-aero-socks-front.jpg' },
      { name: 'Aero Overshoes', handle: 'aero-overshoes', category: 'accessories', price: '£25.00',
        image: '/images/clubs/taap-racing/taap-aero-overshoes-front.jpg' },
      { name: 'Aero Mitts', handle: 'aero-mitts', category: 'accessories', price: '£20.00',
        image: '/images/clubs/taap-racing/taap-aero-mitts-front.jpg' },
      { name: 'Leg Warmers', handle: 'leg-warmers', category: 'accessories', price: '£20.00',
        image: '/images/clubs/taap-racing/taap-aero-leg-warmers-front.jpg' },
    ],
  },
]

export function getClubByHandle(handle: string): Club | undefined {
  return clubs.find(c => c.handle === handle)
}

export function getClubByPassword(password: string): Club | undefined {
  const entered = password.toLowerCase()
  return clubs.find(c =>
    [c.password].concat(c.altPasswords ?? []).some(p => p.toLowerCase() === entered)
  )
}
