import type { Product } from '@/types/product'

// Blank placeholder — replace with real product photography
const img = (seed: string, w = 800, h = 1000) => ({
  id: `img-${seed}`,
  url: `/images/blank.png`,
  altText: null,
  width: w,
  height: h,
})

// Size runs. Labels follow the site convention (2XS / 2XL, never XXS / XXL —
// the order dashboard and stock.csv use the same spelling).
//   sizes()        — XS–XL (+ optional extras): retail stock products and the
//                    sized accessories (mitts, arm/knee/leg warmers).
//   garmentSizes() — 2XS–2XL: every made-to-order garment (jerseys, jackets,
//                    gilets, bibs, tights, skinsuits, running tops), i.e. what
//                    the club shops sell. Club PDPs show every variant as
//                    orderable, so no stock.csv rows are needed for 2XS/2XL.
//   footSizes()    — S–XL by shoe size: socks and overshoes (supplier charts:
//                    S 36–38, M 38–42, L 42–45, XL 45–47 EU). Replaced the
//                    old S/M + L/XL sock sizes on 2026-11-01; those two labels
//                    survive only on club orders placed before then.
// scripts/sync-stock.mjs text-parses these calls and mirrors ALL THREE lists —
// change it in step with any edit here.
const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL']
const GARMENT_SIZES = ['2XS', 'XS', 'S', 'M', 'L', 'XL', '2XL']
const FOOT_SIZES = ['S', 'M', 'L', 'XL']

const variantNode = (id: string, price: string, label: string) => ({
  id: `${id}_${label.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
  title: label,
  availableForSale: true,
  price: { amount: price, currencyCode: 'GBP' },
  selectedOptions: [{ name: 'Size', value: label }],
})

const sizes = (id: string, price: string, extra: string[] = []) => ({
  nodes: [...STANDARD_SIZES, ...extra].map(label => variantNode(id, price, label)),
})

const garmentSizes = (id: string, price: string) => ({
  nodes: GARMENT_SIZES.map(label => variantNode(id, price, label)),
})

const footSizes = (id: string, price: string) => ({
  nodes: FOOT_SIZES.map(label => variantNode(id, price, label)),
})

const col = (handle: string, title: string) => ({
  collections: { nodes: [{ handle, title }] },
})

export const products: Product[] = [

  // ─── RACE COLLECTION ────────────────────────────────────────────────────────

  {
    id: 'prod_001', handle: 'ss-race-jersey', title: 'SS Race Jersey',
    description: 'All the intent of a skinsuit. The versatility of a jersey. The Race Jersey is engineered from the same performance philosophy as our Aerosuit, translating race-day aerodynamics into a full-zip jersey format. Textured aero sleeves reduce drag where it matters most.',
    bullets: [
      'Textured aero sleeves reduce aerodynamic drag',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets',
      'Designed and developed by riders, for the demands of race-day performance',
    ],
    seo: {
      title: 'Race Cycling Jersey | Aero Performance Jersey | Proton Lab',
      description: 'Race-fit, aero textured sleeves and full-zip construction. The Proton Lab Race Jersey delivers skinsuit performance in jersey format.',
      keywords: 'aero cycling jersey, race fit cycling jersey, performance cycling jersey, custom race jersey, road race jersey, aero sleeve jersey, custom cycling kit, premium cycling jersey UK, race day cycling apparel',
    },
    featuredImage: { id: 'img-ss-race-jersey-1', url: '/images/products/ss-race-jersey/ss-race-jersey1.jpg?v=3', altText: 'SS Race Jersey', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-race-jersey-1', url: '/images/products/ss-race-jersey/ss-race-jersey1.jpg?v=3', altText: 'SS Race Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-race-jersey-2', url: '/images/products/ss-race-jersey/ss-race-jersey2.jpg?v=3', altText: 'SS Race Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-race-jersey-3', url: '/images/products/ss-race-jersey/ss-race-jersey3.jpg?v=3', altText: 'SS Race Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-race-jersey-4', url: '/images/products/ss-race-jersey/ss-race-jersey4.jpg', altText: 'SS Race Jersey', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('001', '95.00'),
    priceRange: { minVariantPrice: { amount: '95.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['jersey', 'race', 'short-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_002', handle: 'ss-zipperless-jersey', title: 'SS Zipperless Jersey',
    description: 'When the temperature climbs and every detail counts, the zipper becomes the first thing you\'d remove. The Zipperless Jersey is built for exactly that — a clean, uninterrupted silhouette that sits flush to the body with nothing to catch the wind. A specialist piece, designed for the days that demand it.',
    bullets: [
      'Zipperless construction for an uninterrupted aerodynamic profile',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets',
      'Designed and developed by riders, for warm weather performance',
    ],
    seo: {
      title: 'Zipperless Cycling Jersey | Aero Warm Weather Jersey | Proton Lab',
      description: 'Clean silhouette, no zip, no compromise. The Proton Lab Zipperless Jersey is built for warm weather racing and performance riding.',
      keywords: 'zipperless cycling jersey, zipless cycling jersey, aero cycling jersey, warm weather cycling jersey, race fit jersey, custom cycling kit, premium cycling apparel UK',
    },
    featuredImage: img('ss-zipperless-jersey'), images: { nodes: [img('ss-zipperless-jersey')] },
    variants: garmentSizes('002', '80.00'),
    priceRange: { minVariantPrice: { amount: '80.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['jersey', 'race', 'short-sleeve', 'zipperless'], availableForSale: true,
  },
  {
    id: 'prod_003', handle: 'ls-fleece-jersey', title: 'LS Fleece Jersey',
    description: 'For the rides that sit between seasons. The Fleece Jersey pairs a light fleece lining with a relaxed fit — built for the cool mornings of spring and the fading light of autumn, where you need just enough warmth without sacrificing how the kit moves with you.',
    bullets: [
      'Light fleece lining for warmth without bulk',
      'Relaxed-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the shoulder seasons',
    ],
    seo: {
      title: 'Fleece Cycling Jersey | Autumn Spring Cycling Jersey | Proton Lab',
      description: 'Light fleece lining, relaxed fit. The Proton Lab Fleece Jersey is built for spring and autumn riding where warmth and comfort matter most.',
      keywords: 'fleece cycling jersey, autumn cycling jersey, spring cycling jersey, thermal cycling jersey, relaxed fit jersey, shoulder season cycling, custom cycling kit UK',
    },
    featuredImage: { id: 'img-ls-fleece-jersey-1', url: '/images/products/ls-fleece-jersey/ls-fleece-jersey1.jpg?v=3', altText: 'LS Fleece Jersey — front', width: 1365, height: 2048 },
    images: { nodes: [
      { id: 'img-ls-fleece-jersey-1', url: '/images/products/ls-fleece-jersey/ls-fleece-jersey1.jpg?v=3', altText: 'LS Fleece Jersey — front', width: 1365, height: 2048 },
      { id: 'img-ls-fleece-jersey-2', url: '/images/products/ls-fleece-jersey/ls-fleece-jersey2.jpg?v=3', altText: 'LS Fleece Jersey — back', width: 1365, height: 2048 },
      { id: 'img-ls-fleece-jersey-3', url: '/images/products/ls-fleece-jersey/ls-fleece-jersey3.jpg?v=3', altText: 'LS Fleece Jersey — custom design example, front', width: 1365, height: 2048 },
      { id: 'img-ls-fleece-jersey-4', url: '/images/products/ls-fleece-jersey/ls-fleece-jersey4.jpg?v=3', altText: 'LS Fleece Jersey — custom design example, back', width: 1365, height: 2048 },
    ]},
    variants: garmentSizes('003', '90.00'),
    priceRange: { minVariantPrice: { amount: '90.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['jersey', 'race', 'long-sleeve', 'fleece', 'winter'], availableForSale: true,
  },
  {
    id: 'prod_004', handle: 'race-bib-shorts', title: 'Race Bib Shorts',
    description: 'Designed to disappear on the bike. The Race Bib Shorts are built around maximum compression and minimal distraction — a highly compressive fabric that locks everything in place, laser-cut grippers with seamless ends that hold without pressure, and an Elastic Interface® chamois engineered for the demands of race pace.',
    bullets: [
      'Highly compressive fabric construction for race-day performance',
      'Laser-cut grippers with seamless ends',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the demands of race-day performance',
    ],
    seo: {
      title: 'Race Bib Shorts | Compressive Cycling Bib Shorts | Proton Lab',
      description: 'Highly compressive fabric, laser-cut grippers and Elastic Interface® chamois. The Proton Lab Race Bib Shorts are built for race-day performance.',
      keywords: 'race bib shorts, compressive bib shorts, cycling bib shorts, custom bib shorts, laser cut grippers, elastic interface chamois, premium cycling shorts UK',
    },
    featuredImage: { id: 'img-race-bib-shorts-1', url: '/images/products/race-bib-shorts/race-bib-shorts1.jpg?v=2', altText: 'Race Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-race-bib-shorts-1', url: '/images/products/race-bib-shorts/race-bib-shorts1.jpg?v=2', altText: 'Race Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-race-bib-shorts-2', url: '/images/products/race-bib-shorts/race-bib-shorts2.jpg', altText: 'Race Bib Shorts', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('004', '110.00'),
    priceRange: { minVariantPrice: { amount: '110.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['shorts', 'race', 'bib'], availableForSale: true,
  },
  {
    id: 'prod_005', handle: 'training-bib-tights', title: 'Training Bib Tights',
    description: 'When the temperature drops but the training doesn\'t. The Training Bib Tights are built around a thermal fleece-lined construction that keeps your legs warm through the coldest rides — the same Elastic Interface® chamois as the rest of the shorts range, in a full-length tight built for winter miles.',
    bullets: [
      'Thermal fleece-lined construction for winter warmth',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Race-fit',
      'Designed and developed by riders, for the demands of winter training',
    ],
    seo: {
      title: 'Training Bib Tights | Thermal Cycling Tights | Proton Lab',
      description: 'Thermal fleece lining, Elastic Interface® chamois and race-fit construction. The Proton Lab Training Bib Tights are built for winter training without compromise.',
      keywords: 'training bib tights, thermal cycling tights, winter cycling tights, fleece lined bib tights, custom cycling tights, winter cycling kit UK',
    },
    featuredImage: { id: 'img-training-bib-tights-1', url: '/images/products/training-bib-tights/training-bib-tights1.jpg?v=3', altText: 'Training Bib Tights', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-training-bib-tights-1', url: '/images/products/training-bib-tights/training-bib-tights1.jpg?v=3', altText: 'Training Bib Tights', width: 1333, height: 2000 },
      { id: 'img-training-bib-tights-2', url: '/images/products/training-bib-tights/training-bib-tights2.jpg', altText: 'Training Bib Tights', width: 1333, height: 2000 },
      { id: 'img-training-bib-tights-3', url: '/images/products/training-bib-tights/training-bib-tights3.jpg', altText: 'Training Bib Tights', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('005', '120.00'),
    priceRange: { minVariantPrice: { amount: '120.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['shorts', 'tights', 'winter', 'race'], availableForSale: true,
  },
  {
    id: 'prod_006', handle: 'winter-jacket', title: 'Winter Jacket',
    description: 'When the temperature drops, the training doesn\'t stop. The Winter Jacket is built around a thick fleece lining and softshell construction that keeps you warm through the coldest months — a relaxed fit designed for comfort over long winter miles, without sacrificing how it moves with you on the bike.',
    bullets: [
      'Softshell construction with thick fleece lining for winter warmth',
      'Relaxed-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets',
      'Designed and developed by riders, for the demands of winter training',
    ],
    seo: {
      title: 'Winter Cycling Jacket | Thermal Softshell Cycling Jacket | Proton Lab',
      description: 'Thick fleece lining, softshell construction and relaxed fit. The Proton Lab Winter Jacket is built for riders who train through the coldest months.',
      keywords: 'winter cycling jacket, thermal cycling jacket, softshell cycling jacket, fleece cycling jacket, custom cycling jacket, winter cycling kit, cycling jacket UK',
    },
    featuredImage: { id: 'img-winter-jacket-1', url: '/images/products/winter-jacket/winter-jacket1.jpg?v=3', altText: 'Winter Jacket', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-winter-jacket-1', url: '/images/products/winter-jacket/winter-jacket1.jpg?v=3', altText: 'Winter Jacket', width: 1333, height: 2000 },
      { id: 'img-winter-jacket-2', url: '/images/products/winter-jacket/winter-jacket2.jpg?v=3', altText: 'Winter Jacket', width: 1333, height: 2000 },
      { id: 'img-winter-jacket-3', url: '/images/products/winter-jacket/winter-jacket3.jpg?v=3', altText: 'Winter Jacket', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('006', '110.00'),
    priceRange: { minVariantPrice: { amount: '110.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['jacket', 'winter', 'outerwear'], availableForSale: true,
  },
  {
    id: 'prod_007', handle: 'summer-gilet', title: 'Summer Gilet',
    description: 'The ride starts cold. It won\'t stay that way. The Summer Gilet is built for the early miles — a windproof front panel cuts the chill while the thin rear mesh keeps air moving as the pace and temperature rise. Easily packable, so when you no longer need it, it disappears into your pocket.',
    bullets: [
      'Windproof front panel with thin rear mesh for active ventilation',
      'Easily packable — stows directly into a rear pocket',
      '2-way zip for ventilation and layering versatility',
      'Race-fit',
      '3 rear pockets',
      'Designed and developed by riders, for variable conditions',
    ],
    seo: {
      title: 'Summer Cycling Gilet | Packable Windproof Gilet | Proton Lab',
      description: 'Windproof front, mesh rear and packable design. The Proton Lab Summer Gilet is built for variable conditions and early morning rides.',
      keywords: 'summer cycling gilet, packable cycling gilet, windproof cycling gilet, cycling gilet, custom cycling gilet, lightweight cycling gilet, cycling gilet UK',
    },
    featuredImage: { id: 'img-summer-gilet-1', url: '/images/products/summer-gilet/summer-gilet1.jpg?v=2', altText: 'Summer Gilet', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-summer-gilet-1', url: '/images/products/summer-gilet/summer-gilet1.jpg?v=2', altText: 'Summer Gilet', width: 1333, height: 2000 },
      { id: 'img-summer-gilet-2', url: '/images/products/summer-gilet/summer-gilet2.jpg?v=2', altText: 'Summer Gilet', width: 1333, height: 2000 },
      { id: 'img-summer-gilet-3', url: '/images/products/summer-gilet/summer-gilet3.jpg?v=3', altText: 'Summer Gilet', width: 1333, height: 2000 },
      { id: 'img-summer-gilet-4', url: '/images/products/summer-gilet/summer-gilet4.jpg?v=2', altText: 'Summer Gilet', width: 1333, height: 2000 },
      { id: 'img-summer-gilet-5', url: '/images/products/summer-gilet/summer-gilet5.jpg?v=3', altText: 'Summer Gilet', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('007', '55.00'),
    priceRange: { minVariantPrice: { amount: '55.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['gilet', 'summer', 'outerwear', 'packable'], availableForSale: true,
  },
  {
    id: 'prod_008', handle: 'winter-gilet', title: 'Winter Gilet',
    description: 'The layer that changes everything. The Winter Gilet is built around a thick thermal construction designed to sit over your base kit and lock in core warmth on the coldest rides — versatile enough to layer under a jacket or wear alone when the temperature sits just above freezing.',
    bullets: [
      'Thick thermal construction for core warmth',
      '2-way zip for ventilation and layering versatility',
      'Relaxed-fit',
      'Breathable Italian Miti fabric construction',
      'Front pocket and 3 rear pockets',
      'Designed and developed by riders, for the demands of winter riding',
    ],
    seo: {
      title: 'Winter Cycling Gilet | Thermal Layering Gilet | Proton Lab',
      description: 'Thick thermal construction, 2-way zip and front pocket. The Proton Lab Winter Gilet is built for core warmth and layering versatility.',
      keywords: 'winter cycling gilet, thermal cycling gilet, layering cycling gilet, 2-way zip gilet, custom cycling gilet, winter cycling kit, cycling gilet UK',
    },
    featuredImage: img('winter-gilet'), images: { nodes: [img('winter-gilet')] },
    variants: garmentSizes('008', '70.00'),
    priceRange: { minVariantPrice: { amount: '70.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['gilet', 'winter', 'outerwear'], availableForSale: true,
  },
  {
    id: 'prod_009', handle: 'ss-roadsuit', title: 'SS Roadsuit',
    description: 'The purest form of road racing kit. The Roadsuit is built for riders who want the clean efficiency of a skinsuit with the breathability to sustain it across long race efforts — a highly breathable construction that keeps air moving when the pace does too, and a butterfly zip that opens fully for comfort on long days and fast turnarounds at feed zones.',
    bullets: [
      'Highly breathable fabric construction for sustained comfort over long race efforts',
      'Butterfly zip — opens fully for ease of use on and off the bike',
      'Race-fit',
      'Elastic Interface® chamois',
      '2 rear pockets',
      'Designed and developed by riders, for the demands of road racing',
    ],
    seo: {
      title: 'Road Cycling Skinsuit | Breathable Race Skinsuit | Proton Lab',
      description: 'Breathable construction, butterfly zip and Elastic Interface® chamois. The Proton Lab Roadsuit is built for long road race efforts without compromise.',
      keywords: 'road cycling skinsuit, breathable skinsuit, race skinsuit, custom skinsuit, road race suit, cycling one piece suit, premium skinsuit UK',
    },
    featuredImage: { id: 'img-ss-roadsuit-1', url: '/images/products/ss-roadsuit/ss-roadsuit1.jpg?v=4', altText: 'SS Roadsuit', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-roadsuit-1', url: '/images/products/ss-roadsuit/ss-roadsuit1.jpg?v=4', altText: 'SS Roadsuit', width: 1333, height: 2000 },
      { id: 'img-ss-roadsuit-2', url: '/images/products/ss-roadsuit/ss-roadsuit2.jpg?v=4', altText: 'SS Roadsuit', width: 1333, height: 2000 },
      { id: 'img-ss-roadsuit-3', url: '/images/products/ss-roadsuit/ss-roadsuit3.jpg?v=3', altText: 'SS Roadsuit', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('009', '140.00'),
    priceRange: { minVariantPrice: { amount: '140.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['skinsuit', 'race', 'aero'], availableForSale: true,
  },
  {
    id: 'prod_010', handle: 'ss-aerosuit', title: 'SS Aerosuit',
    description: 'Built for the days you\'re in the breakaway. The Aerosuit is constructed from aero-specific fabrics designed to cut through the air and hold nothing back — every panel placed with purpose, every seam considered for speed. When the race is on the line, this is the suit you reach for.',
    bullets: [
      'Aero-specific fabric construction engineered to reduce drag',
      'Race-fit',
      'Elastic Interface® chamois',
      '2 rear pockets',
      'Designed and developed by riders, for race-winning performance',
    ],
    seo: {
      title: 'Aero Cycling Skinsuit | Race Day Aerosuit | Proton Lab',
      description: 'Aero-specific fabric construction and race-fit precision. The Proton Lab Aerosuit is built for the days when the race is on the line.',
      keywords: 'aero cycling skinsuit, aerosuit, race day skinsuit, aerodynamic cycling suit, custom aerosuit, road race skinsuit, premium aerosuit UK',
    },
    featuredImage: { id: 'img-ss-aerosuit-1', url: '/images/products/ss-aerosuit/ss-aerosuit1.jpg?v=3', altText: 'SS Aerosuit', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-aerosuit-1', url: '/images/products/ss-aerosuit/ss-aerosuit1.jpg?v=3', altText: 'SS Aerosuit', width: 1333, height: 2000 },
      { id: 'img-ss-aerosuit-2', url: '/images/products/ss-aerosuit/ss-aerosuit2.jpg?v=2', altText: 'SS Aerosuit', width: 1333, height: 2000 },
      { id: 'img-ss-aerosuit-3', url: '/images/products/ss-aerosuit/ss-aerosuit3.jpg?v=2', altText: 'SS Aerosuit', width: 1333, height: 2000 },
      { id: 'img-ss-aerosuit-4', url: '/images/products/ss-aerosuit/ss-aerosuit4.jpg', altText: 'SS Aerosuit', width: 1333, height: 2000 },
      { id: 'img-ss-aerosuit-5', url: '/images/products/ss-aerosuit/ss-aerosuit5.jpg', altText: 'SS Aerosuit', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('010', '160.00'),
    priceRange: { minVariantPrice: { amount: '160.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['skinsuit', 'race', 'aero', 'tt'], availableForSale: true,
  },
  {
    id: 'prod_011', handle: 'ls-speedsuit', title: 'LS Speedsuit',
    description: 'Designed for one purpose — the clock. The Speedsuit is built around aero-specific fabrics and a full-length sleeve construction that leaves nothing to chance on race day. Every panel is engineered for time trial performance, with a dedicated aero number pocket so the suit stays uninterrupted from start to finish line.',
    bullets: [
      'Aero-specific fabric construction engineered for time trial performance',
      'Full-length sleeve construction for maximum aerodynamic coverage',
      'Aero number pocket',
      'Race-fit',
      'Elastic Interface® chamois',
      'Designed and developed by riders, for the demands of the clock',
    ],
    seo: {
      title: 'Long Sleeve Speedsuit | Time Trial Skinsuit | Proton Lab',
      description: 'Aero fabric construction, full-length sleeves and aero number pocket. The Proton Lab Speedsuit is built for time trial performance.',
      keywords: 'time trial skinsuit, TT suit, long sleeve speedsuit, aero skinsuit, custom TT suit, time trial cycling suit, premium speedsuit UK',
    },
    featuredImage: { id: 'img-ls-speedsuit-1', url: '/images/products/ls-speedsuit/ls-speedsuit1.jpg?v=3', altText: 'LS Speedsuit', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ls-speedsuit-1', url: '/images/products/ls-speedsuit/ls-speedsuit1.jpg?v=3', altText: 'LS Speedsuit', width: 1333, height: 2000 },
      { id: 'img-ls-speedsuit-2', url: '/images/products/ls-speedsuit/ls-speedsuit2.jpg?v=4', altText: 'LS Speedsuit', width: 1333, height: 2000 },
      { id: 'img-ls-speedsuit-3', url: '/images/products/ls-speedsuit/ls-speedsuit3.jpg?v=2', altText: 'LS Speedsuit', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('011', '170.00'),
    priceRange: { minVariantPrice: { amount: '170.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['skinsuit', 'race', 'aero', 'long-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_012', handle: 'ss-trisuit', title: 'SS Trisuit',
    description: 'From the water to the road without missing a beat. The Trisuit is built around compressive race-day fabrics that perform across all three disciplines — a tri-specific chamois pad that supports without slowing you down, and aero sleeves engineered to cut drag on the bike.',
    bullets: [
      'Compressive race-day fabric construction for swim, bike and run performance',
      'Aero sleeves engineered to reduce drag on the bike',
      'Tri-specific chamois pad',
      '2 rear pockets for on-bike nutrition',
      'Race-fit',
      'Designed and developed by riders, for the demands of race-day',
    ],
    seo: {
      title: 'Triathlon Suit | Aero Race Day Trisuit | Proton Lab',
      description: 'Compressive fabrics, aero sleeves and tri-specific chamois. The Proton Lab Trisuit is built for race-day performance across all three disciplines.',
      keywords: 'trisuit, triathlon suit, aero trisuit, race day trisuit, custom trisuit, compressive trisuit, triathlon race suit UK',
    },
    featuredImage: { id: 'img-ss-trisuit-1', url: '/images/products/ss-trisuit/ss-trisuit1.JPG?v=2', altText: 'SS Trisuit', width: 546, height: 795 },
    images: { nodes: [
      { id: 'img-ss-trisuit-1', url: '/images/products/ss-trisuit/ss-trisuit1.JPG?v=2', altText: 'SS Trisuit', width: 546, height: 795 },
      { id: 'img-ss-trisuit-2', url: '/images/products/ss-trisuit/ss-trisuit2.JPG?v=2', altText: 'SS Trisuit', width: 558, height: 862 },
    ]},
    variants: garmentSizes('012', '150.00'),
    priceRange: { minVariantPrice: { amount: '150.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['trisuit', 'triathlon', 'race'], availableForSale: true,
  },
  {
    id: 'prod_013', handle: 'sleeveless-trisuit', title: 'Sleeveless Trisuit',
    description: 'Built for heat, built for speed. The Sleeveless Trisuit is designed for race days where temperature is as much a factor as aerodynamics — breathable panels that keep air moving across all three disciplines, with an open back zip for fast, effortless transitions.',
    bullets: [
      'Breathable panel construction for hot weather race comfort',
      'Tri-specific chamois pad',
      'Open back zip for fast transitions',
      'Race-fit',
      'Designed and developed by riders, for the demands of race-day',
    ],
    seo: {
      title: 'Sleeveless Trisuit | Hot Weather Race Trisuit | Proton Lab',
      description: 'Breathable construction, tri-specific chamois and open back zip. The Proton Lab Sleeveless Trisuit is built for hot weather race-day performance.',
      keywords: 'sleeveless trisuit, hot weather trisuit, triathlon suit, custom trisuit, race day trisuit, triathlon race suit UK',
    },
    featuredImage: { id: 'img-sleeveless-trisuit-1', url: '/images/products/sleeveless-trisuit/sleeveless-trisuit1.jpg?v=2', altText: 'Sleeveless Trisuit', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-sleeveless-trisuit-1', url: '/images/products/sleeveless-trisuit/sleeveless-trisuit1.jpg?v=2', altText: 'Sleeveless Trisuit', width: 1333, height: 2000 },
      { id: 'img-sleeveless-trisuit-2', url: '/images/products/sleeveless-trisuit/sleeveless-trisuit2.jpg?v=2', altText: 'Sleeveless Trisuit', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('013', '140.00'),
    priceRange: { minVariantPrice: { amount: '140.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['trisuit', 'triathlon', 'race', 'sleeveless'], availableForSale: true,
  },
  {
    id: 'prod_014', handle: 'aero-socks', title: 'Aero Socks',
    description: 'The Aero Socks are built from a textured aero fabric that delivers aerodynamic savings at every speed — the finishing touch to a complete race-day setup.',
    bullets: [
      'Textured aero fabric construction for aerodynamic savings at every speed',
      'Designed and developed by riders, for race-day performance',
    ],
    seo: {
      title: 'Aero Cycling Socks | Race Day Cycling Socks | Proton Lab',
      description: 'Textured aero fabric construction. The Proton Lab Aero Socks deliver aerodynamic savings at every speed.',
      keywords: 'aero cycling socks, race day cycling socks, aerodynamic socks, custom cycling socks, premium cycling socks UK',
    },
    featuredImage: { id: 'img-aero-socks-1', url: '/images/products/aero-socks/aero-socks1.jpg?v=2', altText: 'Aero Socks', width: 1600, height: 1066 },
    images: { nodes: [
      { id: 'img-aero-socks-1', url: '/images/products/aero-socks/aero-socks1.jpg?v=2', altText: 'Aero Socks', width: 1600, height: 1066 },
      { id: 'img-aero-socks-2', url: '/images/products/aero-socks/aero-socks2.jpg?v=2', altText: 'Aero Socks', width: 1600, height: 1066 },
      { id: 'img-aero-socks-3', url: '/images/products/aero-socks/aero-socks3.JPG?v=2', altText: 'Aero Socks', width: 595, height: 764 },
      { id: 'img-aero-socks-4', url: '/images/products/aero-socks/aero-socks4.jpg?v=2', altText: 'Aero Socks', width: 1600, height: 1066 },
    ]},
    variants: footSizes('014', '20.00'),
    priceRange: { minVariantPrice: { amount: '20.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'socks', 'aero', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_015', handle: 'aero-mitts', title: 'Aero Mitts',
    description: 'Textured aero fabric extended to every detail. An extended cut that eliminates any gap between suit and glove, leaving nothing to chance at race pace.',
    bullets: [
      'Textured aero fabric construction — the same fabric as our skinsuits',
      'Extended cut for a seamless suit-to-glove transition',
      'Designed and developed by riders, for race-day performance',
    ],
    seo: {
      title: 'Aero Cycling Mitts | Race Day Cycling Gloves | Proton Lab',
      description: 'Textured aero fabric and extended cut. The Proton Lab Aero Mitts deliver race-day aerodynamics to every detail.',
      keywords: 'aero cycling mitts, race day cycling gloves, aero cycling gloves, custom cycling mitts, cycling accessories UK',
    },
    featuredImage: { id: 'img-aero-mitts-1', url: '/images/products/aero-mitts/aero-mitts1.jpg', altText: 'Aero Mitts', width: 1599, height: 2000 },
    images: { nodes: [
      { id: 'img-aero-mitts-1', url: '/images/products/aero-mitts/aero-mitts1.jpg', altText: 'Aero Mitts', width: 1599, height: 2000 },
      { id: 'img-aero-mitts-2', url: '/images/products/aero-mitts/aero-mitts2.jpg', altText: 'Aero Mitts', width: 1600, height: 2000 },
    ]},
    variants: sizes('015', '25.00'),
    priceRange: { minVariantPrice: { amount: '25.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'mitts', 'aero', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_016', handle: 'aero-arm-warmers', title: 'Aero Arm Warmers',
    description: 'The aerodynamic advantage of the Race Jersey, extended to every condition. The Aero Arm Warmers are built from the same textured aero fabric as our skinsuits — adding coverage without adding drag.',
    bullets: [
      'Textured aero fabric construction — the same fabric as our skinsuits',
      'Adds coverage without aerodynamic compromise',
      'Designed and developed by riders, for race-day performance',
    ],
    seo: {
      title: 'Aero Cycling Arm Warmers | Race Day Arm Warmers | Proton Lab',
      description: 'Textured aero fabric construction. The Proton Lab Aero Arm Warmers extend race-day aerodynamics without compromise.',
      keywords: 'aero arm warmers, cycling arm warmers, race day arm warmers, custom arm warmers, aero cycling accessories UK',
    },
    featuredImage: { id: 'img-aero-arm-warmers-1', url: '/images/products/aero-arm-warmers/aero-arm-warmers1.jpg?v=3', altText: 'Aero Arm Warmers', width: 1200, height: 1800 },
    images: { nodes: [
      { id: 'img-aero-arm-warmers-1', url: '/images/products/aero-arm-warmers/aero-arm-warmers1.jpg?v=3', altText: 'Aero Arm Warmers', width: 1200, height: 1800 },
      { id: 'img-aero-arm-warmers-2', url: '/images/products/aero-arm-warmers/aero-arm-warmers2.jpg?v=3', altText: 'Aero Arm Warmers', width: 1333, height: 2000 },
      { id: 'img-aero-arm-warmers-3', url: '/images/products/aero-arm-warmers/aero-arm-warmers3.jpg', altText: 'Aero Arm Warmers', width: 1333, height: 2000 },
    ]},
    variants: sizes('016', '25.00'),
    priceRange: { minVariantPrice: { amount: '25.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'arm-warmers', 'aero', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_017', handle: 'knee-warmers', title: 'Knee Warmers',
    description: 'An extra layer where you need it most. The Knee Warmers are built as a lightweight layering piece for the days where full tights are too much — easy to add, easy to remove.',
    bullets: [
      'Lightweight fabric construction for cool weather layering',
      'Easy on, easy off — packable into a rear pocket',
      'Designed and developed by riders, for variable conditions',
    ],
    seo: {
      title: 'Cycling Knee Warmers | Lightweight Knee Warmers | Proton Lab',
      description: 'Lightweight layering for cool weather riding. The Proton Lab Knee Warmers are built for the days where full tights are too much.',
      keywords: 'cycling knee warmers, lightweight knee warmers, custom knee warmers, cool weather cycling, cycling accessories UK',
    },
    featuredImage: { id: 'img-knee-warmers-1', url: '/images/products/knee-warmers/knee-warmers1.JPG?v=2', altText: 'Knee Warmers', width: 637, height: 660 },
    images: { nodes: [
      { id: 'img-knee-warmers-1', url: '/images/products/knee-warmers/knee-warmers1.JPG?v=2', altText: 'Knee Warmers', width: 637, height: 660 },
    ]},
    variants: sizes('017', '25.00'),
    priceRange: { minVariantPrice: { amount: '25.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'knee-warmers', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_018', handle: 'leg-warmers', title: 'Leg Warmers',
    description: 'Full coverage, without the commitment of tights. The Leg Warmers are built from a thermal fleece-lined fabric for the coldest training days — warm enough to perform, easy enough to remove when conditions change.',
    bullets: [
      'Thermal fleece-lined construction for full leg warmth',
      'Easy on, easy off — packable into a rear pocket',
      'Designed and developed by riders, for cold weather training',
    ],
    seo: {
      title: 'Cycling Leg Warmers | Thermal Leg Warmers | Proton Lab',
      description: 'Thermal fleece-lined construction for cold weather training. The Proton Lab Leg Warmers deliver full leg warmth without the commitment of tights.',
      keywords: 'cycling leg warmers, thermal leg warmers, fleece lined leg warmers, custom leg warmers, cold weather cycling, cycling accessories UK',
    },
    featuredImage: { id: 'img-leg-warmers-1', url: '/images/products/leg-warmers/leg-warmers1.jpg?v=3', altText: 'Leg Warmers', width: 1200, height: 1800 },
    images: { nodes: [
      { id: 'img-leg-warmers-1', url: '/images/products/leg-warmers/leg-warmers1.jpg?v=3', altText: 'Leg Warmers', width: 1200, height: 1800 },
      { id: 'img-leg-warmers-2', url: '/images/products/leg-warmers/leg-warmers2.jpg', altText: 'Leg Warmers', width: 689, height: 609 },
    ]},
    variants: sizes('018', '30.00'),
    priceRange: { minVariantPrice: { amount: '30.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'leg-warmers', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_038', handle: 'aero-leg-warmers', title: 'Aero Leg Warmers',
    description: 'For colder days when you still want to go fast, all the benefits of aero socks, but in a full garment. The Aero Leg Warmers are that early season race-day essential.',
    bullets: [
      'Close-fitting aero construction that holds its shape at speed',
      'Brushed inner face for warmth on cold starts',
      'Easy on, easy off — packable into a rear pocket',
      'Designed and developed by riders, for cold race-day conditions',
    ],
    seo: {
      title: 'Aero Leg Warmers | Race Leg Warmers | Proton Lab',
      description: 'Smooth, close-fitting construction that holds its line at race pace. The Proton Lab Aero Leg Warmers bring full leg warmth to cold starts and early-season racing.',
      keywords: 'aero leg warmers, race leg warmers, cycling leg warmers, custom leg warmers, cold weather racing, cycling accessories UK',
    },
    featuredImage: { id: 'img-aero-leg-warmers-1', url: '/images/products/aero-leg-warmers/aero-leg-warmers1.jpg', altText: 'Aero Leg Warmers', width: 1200, height: 1800 },
    images: { nodes: [
      { id: 'img-aero-leg-warmers-1', url: '/images/products/aero-leg-warmers/aero-leg-warmers1.jpg', altText: 'Aero Leg Warmers', width: 1200, height: 1800 },
    ]},
    variants: sizes('038', '35.00'),
    priceRange: { minVariantPrice: { amount: '35.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'leg-warmers', 'aero', 'moq-10'], availableForSale: true,
  },

  // ─── TRAINING COLLECTION ──────────────────────────────────────────────────

  {
    id: 'prod_019', handle: 'ss-training-jersey', title: 'SS Training Jersey',
    description: 'The jersey you reach for every time. The Training Jersey is built for the miles that matter most — the ones that don\'t make the results sheet but define the rider you become. Race-fit construction and textured arm panels keep you performing at your best, ride after ride.',
    bullets: [
      'Textured arm panels for enhanced performance and structure',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Training Cycling Jersey | Performance Training Jersey | Proton Lab',
      description: 'Race-fit, textured arm panels and breathable fabric construction. The Proton Lab Training Jersey is built for the riders who train hardest.',
      keywords: 'training cycling jersey, performance training jersey, race fit jersey, breathable cycling jersey, custom training kit, daily cycling jersey, premium cycling apparel UK',
    },
    featuredImage: { id: 'img-ss-training-jersey-1', url: '/images/products/ss-training-jersey/ss-training-jersey1.jpg?v=3', altText: 'SS Training Jersey', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-training-jersey-1', url: '/images/products/ss-training-jersey/ss-training-jersey1.jpg?v=3', altText: 'SS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-training-jersey-2', url: '/images/products/ss-training-jersey/ss-training-jersey2.jpg?v=2', altText: 'SS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-training-jersey-3', url: '/images/products/ss-training-jersey/ss-training-jersey3.jpg?v=3', altText: 'SS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-training-jersey-4', url: '/images/products/ss-training-jersey/ss-training-jersey4.jpg?v=3', altText: 'SS Training Jersey', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('019', '70.00'),
    priceRange: { minVariantPrice: { amount: '70.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['jersey', 'training', 'short-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_020', handle: 'ss-club-jersey', title: 'SS Club Jersey',
    description: 'Built for riders who spend their weekends in the saddle, where comfort over distance matters as much as how the kit performs. The entry point to the Proton Lab range, without compromise on what counts.',
    bullets: [
      'Club-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the long days that define the sport',
    ],
    seo: {
      title: 'Club Cycling Jersey | Endurance Road Jersey | Proton Lab',
      description: 'Built for long days in the saddle. The Proton Lab Club Jersey delivers comfort and performance for every endurance ride.',
      keywords: 'club cycling jersey, endurance cycling jersey, long ride jersey, relaxed fit cycling jersey, custom club kit, weekend cycling jersey, premium cycling apparel UK',
    },
    featuredImage: { id: 'img-ss-club-jersey-1', url: '/images/products/ss-club-jersey/ss-club-jersey1.jpg?v=3', altText: 'SS Club Jersey', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-club-jersey-1', url: '/images/products/ss-club-jersey/ss-club-jersey1.jpg?v=3', altText: 'SS Club Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-club-jersey-2', url: '/images/products/ss-club-jersey/ss-club-jersey2.jpg', altText: 'SS Club Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-club-jersey-3', url: '/images/products/ss-club-jersey/ss-club-jersey3.jpg', altText: 'SS Club Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-club-jersey-4', url: '/images/products/ss-club-jersey/ss-club-jersey4.jpg', altText: 'SS Club Jersey', width: 1333, height: 2000 },
      { id: 'img-ss-club-jersey-5', url: '/images/products/ss-club-jersey/ss-club-jersey5.jpg', altText: 'SS Club Jersey', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('020', '50.00'),
    priceRange: { minVariantPrice: { amount: '50.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['jersey', 'training', 'club', 'short-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_021', handle: 'ls-training-jersey', title: 'LS Training Jersey',
    description: 'The same jersey you reach for every time, now with full length sleeves. The LS Training Jersey carries all the performance of its short sleeve counterpart — the same race-fit construction, the same textured arm panels — built for the riders who prefer the coverage.',
    bullets: [
      'Textured arm panels for enhanced performance and structure',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Long Sleeve Training Jersey | Performance Cycling Jersey | Proton Lab',
      description: 'Full sleeve coverage, same race-fit performance. The Proton Lab LS Training Jersey is built for riders who prefer the coverage without compromise.',
      keywords: 'long sleeve cycling jersey, race fit long sleeve jersey, training cycling jersey, custom cycling kit UK, performance long sleeve jersey',
    },
    featuredImage: { id: 'img-ls-training-jersey-1', url: '/images/products/ls-training-jersey/ls-training-jersey1.jpg?v=3', altText: 'LS Training Jersey', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ls-training-jersey-1', url: '/images/products/ls-training-jersey/ls-training-jersey1.jpg?v=3', altText: 'LS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ls-training-jersey-2', url: '/images/products/ls-training-jersey/ls-training-jersey2.jpg?v=3', altText: 'LS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ls-training-jersey-3', url: '/images/products/ls-training-jersey/ls-training-jersey3.jpg?v=2', altText: 'LS Training Jersey', width: 1333, height: 2000 },
      { id: 'img-ls-training-jersey-4', url: '/images/products/ls-training-jersey/ls-training-jersey4.jpg', altText: 'LS Training Jersey', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('021', '75.00'),
    priceRange: { minVariantPrice: { amount: '75.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['jersey', 'training', 'long-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_022', handle: 'mtb-jersey', title: 'MTB Jersey',
    description: 'The Trail Jersey is designed around the demands of mountain biking — a loose, baggy fit that moves with you through technical terrain, a dropped tail for full coverage in the attack position, and a scooped U-neck built for the MTB riding position.',
    bullets: [
      'Loose baggy fit — cut specifically for trail and bike park riding',
      'Dropped tail for full coverage in the MTB position',
      'Scooped U-neck designed for comfort on the trail',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for trail and bike park performance',
    ],
    seo: {
      title: 'MTB Trail Jersey | Mountain Bike Jersey | Proton Lab',
      description: 'Loose fit, dropped tail, scooped U-neck. The Proton Lab Trail Jersey is built for trail riders and bike park performance.',
      keywords: 'MTB jersey, mountain bike jersey, trail jersey, bike park jersey, loose fit cycling jersey, custom MTB kit, baggy cycling jersey UK',
    },
    featuredImage: { id: 'img-mtb-jersey-1', url: '/images/products/mtb-jersey/mtb-jersey1.jpg?v=2', altText: 'MTB Jersey', width: 1066, height: 1600 },
    images: { nodes: [
      { id: 'img-mtb-jersey-1', url: '/images/products/mtb-jersey/mtb-jersey1.jpg?v=2', altText: 'MTB Jersey', width: 1066, height: 1600 },
    ]},
    variants: garmentSizes('022', '35.00'),
    priceRange: { minVariantPrice: { amount: '35.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['jersey', 'mtb', 'off-road'], availableForSale: true,
  },
  {
    id: 'prod_023', handle: 'training-bib-shorts', title: 'Training Bib Shorts',
    description: 'Built for the hours you put in before race day. The Training Bib Shorts deliver performance-level compression in a fabric engineered for comfort over longer efforts — supportive enough to perform, forgiving enough to train in day after day.',
    bullets: [
      'Performance compression fabric for sustained comfort on long efforts',
      'Laser-cut grippers with seamless ends',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Training Bib Shorts | Performance Cycling Bib Shorts | Proton Lab',
      description: 'Performance compression, Elastic Interface® chamois and laser-cut grippers. The Proton Lab Training Bib Shorts are built for the riders who train hardest.',
      keywords: 'training bib shorts, performance bib shorts, cycling bib shorts, comfortable bib shorts, custom cycling shorts, elastic interface chamois, premium cycling shorts UK',
    },
    featuredImage: { id: 'img-training-bib-shorts-1', url: '/images/products/training-bib-shorts/training-bib-shorts1.jpg?v=3', altText: 'Training Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-training-bib-shorts-1', url: '/images/products/training-bib-shorts/training-bib-shorts1.jpg?v=3', altText: 'Training Bib Shorts', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('023', '90.00'),
    priceRange: { minVariantPrice: { amount: '90.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['shorts', 'training', 'bib'], availableForSale: true,
  },
  {
    id: 'prod_024', handle: 'club-bib-shorts', title: 'Club Bib Shorts',
    description: 'The entry point to the Proton Lab shorts range — without compromise on what matters most. The Club Bib Shorts are built for long days in the saddle, where a relaxed fit and reliable chamois make the difference between a good ride and a great one.',
    bullets: [
      'Club-fit',
      'Elastic Interface® chamois — the same grade as the Race and Training shorts',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the long days that define the sport',
    ],
    seo: {
      title: 'Club Bib Shorts | Endurance Cycling Bib Shorts | Proton Lab',
      description: 'Relaxed fit, Elastic Interface® chamois. The Proton Lab Club Bib Shorts are built for long days in the saddle without compromise.',
      keywords: 'club bib shorts, endurance bib shorts, relaxed fit bib shorts, cycling bib shorts, custom cycling shorts, elastic interface chamois, cycling shorts UK',
    },
    featuredImage: { id: 'img-club-bib-shorts-1', url: '/images/products/club-bib-shorts/club-bib-shorts1.jpg?v=3', altText: 'Club Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-club-bib-shorts-1', url: '/images/products/club-bib-shorts/club-bib-shorts1.jpg?v=3', altText: 'Club Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-club-bib-shorts-2', url: '/images/products/club-bib-shorts/club-bib-shorts2.jpg', altText: 'Club Bib Shorts', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('024', '65.00'),
    priceRange: { minVariantPrice: { amount: '65.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['shorts', 'training', 'club', 'bib'], availableForSale: true,
  },
  {
    id: 'prod_025', handle: 'training-mitts', title: 'Training Mitts',
    description: 'Comfortable enough for long efforts, precise enough to never get in the way. The Training Mitts are constructed from a breathable fabric that keeps your hands comfortable across long training rides — slim enough to maintain full dexterity on the bike.',
    bullets: [
      'Breathable fabric construction for sustained comfort',
      'Slim profile for full dexterity and control',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Training Cycling Mitts | Performance Cycling Gloves | Proton Lab',
      description: 'Breathable, slim profile construction. The Proton Lab Training Mitts deliver comfort and control for the demands of daily training.',
      keywords: 'training cycling mitts, cycling gloves, custom cycling mitts, breathable cycling mitts, cycling accessories UK',
    },
    featuredImage: { id: 'img-training-mitts-1', url: '/images/products/training-mitts/training-mitts1.jpg', altText: 'Training Mitts', width: 1600, height: 2000 },
    images: { nodes: [
      { id: 'img-training-mitts-1', url: '/images/products/training-mitts/training-mitts1.jpg', altText: 'Training Mitts', width: 1600, height: 2000 },
      { id: 'img-training-mitts-2', url: '/images/products/training-mitts/training-mitts2.jpg', altText: 'Training Mitts', width: 1600, height: 2000 },
      { id: 'img-training-mitts-3', url: '/images/products/training-mitts/training-mitts3.jpg', altText: 'Training Mitts', width: 1600, height: 2000 },
    ]},
    variants: sizes('025', '20.00'),
    priceRange: { minVariantPrice: { amount: '20.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['accessories', 'mitts', 'training', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_026', handle: 'arm-warmers', title: 'Arm Warmers',
    description: 'The simplest way to add warmth without the bulk, the Arm Warmers are built for the rides where the temperature is unpredictable and packable for when the sun breaks through.',
    bullets: [
      'Thermal fabric construction for cool weather comfort',
      'Easy on, easy off — packable into a rear pocket',
      'Designed and developed by riders, for variable conditions',
    ],
    seo: {
      title: 'Cycling Arm Warmers | Thermal Arm Warmers | Proton Lab',
      description: 'Thermal fabric construction for cool weather comfort. The Proton Lab Arm Warmers are built for unpredictable conditions.',
      keywords: 'cycling arm warmers, thermal arm warmers, custom arm warmers, cool weather cycling, cycling accessories UK',
    },
    featuredImage: { id: 'img-arm-warmers-1', url: '/images/products/arm-warmers/arm-warmers1.jpg', altText: 'Arm Warmers', width: 1200, height: 1800 },
    images: { nodes: [
      { id: 'img-arm-warmers-1', url: '/images/products/arm-warmers/arm-warmers1.jpg', altText: 'Arm Warmers', width: 1200, height: 1800 },
    ]},
    variants: sizes('026', '20.00'),
    priceRange: { minVariantPrice: { amount: '20.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['accessories', 'arm-warmers', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_027', handle: 'buff', title: 'Buff',
    description: 'A simple piece, done properly. The Proton Lab Buff keeps the elements off your neck and face on the coldest rides — lightweight, packable, and built to the same standard as the rest of the range.',
    bullets: [
      'Lightweight construction for cold weather comfort',
      'Versatile wear — neck, face, or head coverage',
      'Designed and developed by riders, for the demands of winter riding',
    ],
    seo: {
      title: 'Cycling Buff | Neck Warmer | Proton Lab',
      description: 'Lightweight and versatile. The Proton Lab Buff delivers cold weather protection built to the same standard as the rest of the range.',
      keywords: 'cycling buff, neck warmer, cycling neck warmer, custom cycling buff, winter cycling accessories UK',
    },
    featuredImage: { id: 'img-buff-1', url: '/images/products/buff/buff1.jpg', altText: 'Buff', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-buff-1', url: '/images/products/buff/buff1.jpg', altText: 'Buff', width: 1333, height: 2000 },
    ]},
    variants: {
      nodes: [
        { id: 'v027_os', title: 'One Size', availableForSale: true, price: { amount: '10.00', currencyCode: 'GBP' }, selectedOptions: [{ name: 'Size', value: 'One Size' }] },
      ],
    },
    priceRange: { minVariantPrice: { amount: '10.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['accessories', 'headwear', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_028', handle: 'cycling-cap', title: 'Cycling Cap',
    description: 'The finishing touch to any kit. The Proton Lab Cycling Cap is a classic piece built for sun, rain, and everything in between — worn under a helmet or off the bike, it carries the same attention to detail as every piece in the range.',
    bullets: [
      'Classic cycling cap construction',
      'Worn under helmet or off the bike',
      'Designed and developed by riders, for every ride',
    ],
    seo: {
      title: 'Cycling Cap | Classic Cycling Cap | Proton Lab',
      description: 'Classic construction, worn on and off the bike. The Proton Lab Cycling Cap carries the same attention to detail as every piece in the range.',
      keywords: 'cycling cap, classic cycling cap, custom cycling cap, cycling accessories, cycling cap UK',
    },
    featuredImage: img('cycling-cap'), images: { nodes: [img('cycling-cap')] },
    variants: {
      nodes: [
        { id: 'v028_os', title: 'One Size', availableForSale: true, price: { amount: '10.00', currencyCode: 'GBP' }, selectedOptions: [{ name: 'Size', value: 'One Size' }] },
      ],
    },
    priceRange: { minVariantPrice: { amount: '10.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['accessories', 'headwear', 'moq-10'], availableForSale: true,
  },

  // ─── SUMMER 2026 COLLECTION ─────────────────────────────────────────────────
  // Seasonal drop. Jerseys built on the SS Training Jersey; shorts on the
  // Training Bib Shorts. Gated live via SUMMER_2026_LIVE in lib/api.ts.

  {
    id: 'prod_029', handle: 'sunset-jersey', title: 'Sunset Jersey',
    description: 'The jersey you reach for every time — built for the miles that matter most, the ones that don\'t make the results sheet but define the rider you become. Race-fit construction and textured arm panels keep you performing at your best, ride after ride.',
    bullets: [
      'Textured arm panels for enhanced performance and structure',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Sunset Jersey | Summer 2026 Training Jersey | Proton Lab',
      description: 'Race-fit, textured arm panels and breathable fabric construction. The Sunset Jersey from the Proton Lab Summer 2026 collection.',
      keywords: 'sunset cycling jersey, summer cycling jersey, training cycling jersey, race fit jersey, breathable cycling jersey, premium cycling apparel UK',
    },
    featuredImage: { id: 'img-sunset-jersey-1', url: '/images/products/sunset-jersey/sunset-jersey1.jpg?v=4', altText: 'Sunset Jersey', width: 3840, height: 4800 },
    images: { nodes: [
      { id: 'img-sunset-jersey-1', url: '/images/products/sunset-jersey/sunset-jersey1.jpg?v=4', altText: 'Sunset Jersey', width: 3840, height: 4800 },
      { id: 'img-sunset-jersey-2', url: '/images/products/sunset-jersey/sunset-jersey2.jpg?v=3', altText: 'Sunset Jersey', width: 3581, height: 4476 },
      { id: 'img-sunset-jersey-3', url: '/images/products/sunset-jersey/sunset-jersey3.jpg?v=2', altText: 'Sunset Jersey', width: 4000, height: 5000 },
      { id: 'img-sunset-jersey-4', url: '/images/products/sunset-jersey/sunset-jersey4.jpg?v=2', altText: 'Sunset Jersey', width: 4000, height: 5000 },
      { id: 'img-sunset-jersey-5', url: '/images/products/sunset-jersey/sunset-jersey5.jpg', altText: 'Sunset Jersey', width: 1333, height: 2000 },
      { id: 'img-sunset-jersey-6', url: '/images/products/sunset-jersey/sunset-jersey6.jpg', altText: 'Sunset Jersey', width: 1333, height: 2000 },
    ]},
    variants: sizes('029', '85.00'),
    priceRange: { minVariantPrice: { amount: '85.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['jersey', 'training', 'short-sleeve', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_031', handle: 'red-sky-jersey', title: 'Red Sky Jersey',
    description: 'The jersey you reach for every time — built for the miles that matter most, the ones that don\'t make the results sheet but define the rider you become. Race-fit construction and textured arm panels keep you performing at your best, ride after ride.',
    bullets: [
      'Textured arm panels for enhanced performance and structure',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Red Sky Jersey | Summer 2026 Training Jersey | Proton Lab',
      description: 'Race-fit, textured arm panels and breathable fabric construction. The Red Sky Jersey from the Proton Lab Summer 2026 collection.',
      keywords: 'red sky cycling jersey, summer cycling jersey, training cycling jersey, race fit jersey, breathable cycling jersey, premium cycling apparel UK',
    },
    featuredImage: { id: 'img-red-sky-jersey-1', url: '/images/products/red-sky-jersey/red-sky-jersey1.jpg', altText: 'Red Sky Jersey', width: 3874, height: 4842 },
    images: { nodes: [
      { id: 'img-red-sky-jersey-1', url: '/images/products/red-sky-jersey/red-sky-jersey1.jpg', altText: 'Red Sky Jersey', width: 3874, height: 4842 },
      { id: 'img-red-sky-jersey-2', url: '/images/products/red-sky-jersey/red-sky-jersey2.jpg?v=2', altText: 'Red Sky Jersey', width: 2141, height: 2676 },
      { id: 'img-red-sky-jersey-3', url: '/images/products/red-sky-jersey/red-sky-jersey3.jpg?v=2', altText: 'Red Sky Jersey', width: 3899, height: 4874 },
      { id: 'img-red-sky-jersey-4', url: '/images/products/red-sky-jersey/red-sky-jersey4.jpg?v=3', altText: 'Red Sky Jersey', width: 3123, height: 3904 },
      { id: 'img-red-sky-jersey-5', url: '/images/products/red-sky-jersey/red-sky-jersey5.png', altText: 'Red Sky Jersey', width: 1333, height: 2000 },
      { id: 'img-red-sky-jersey-6', url: '/images/products/red-sky-jersey/red-sky-jersey6.jpg', altText: 'Red Sky Jersey', width: 1333, height: 2000 },
    ]},
    variants: sizes('031', '85.00'),
    priceRange: { minVariantPrice: { amount: '85.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['jersey', 'training', 'short-sleeve', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_030', handle: 'ocean-blue-jersey', title: 'Ocean Blue Jersey',
    description: 'The jersey you reach for every time — built for the miles that matter most, the ones that don\'t make the results sheet but define the rider you become. Race-fit construction and textured arm panels keep you performing at your best, ride after ride.',
    bullets: [
      'Textured arm panels for enhanced performance and structure',
      'Race-fit',
      'Breathable Italian Miti fabric construction',
      '3 rear pockets with secure zip pocket',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Ocean Blue Jersey | Summer 2026 Training Jersey | Proton Lab',
      description: 'Race-fit, textured arm panels and breathable fabric construction. The Ocean Blue Jersey from the Proton Lab Summer 2026 collection.',
      keywords: 'ocean blue cycling jersey, summer cycling jersey, training cycling jersey, race fit jersey, breathable cycling jersey, premium cycling apparel UK',
    },
    featuredImage: { id: 'img-ocean-blue-jersey-1', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey1.jpg?v=2', altText: 'Ocean Blue Jersey', width: 4000, height: 5000 },
    images: { nodes: [
      { id: 'img-ocean-blue-jersey-1', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey1.jpg?v=2', altText: 'Ocean Blue Jersey', width: 4000, height: 5000 },
      { id: 'img-ocean-blue-jersey-2', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey2.jpg?v=2', altText: 'Ocean Blue Jersey', width: 2254, height: 2817 },
      { id: 'img-ocean-blue-jersey-3', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey3.jpg', altText: 'Ocean Blue Jersey', width: 4000, height: 5000 },
      { id: 'img-ocean-blue-jersey-4', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey4.jpg', altText: 'Ocean Blue Jersey', width: 3382, height: 5073 },
      { id: 'img-ocean-blue-jersey-5', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey5.jpg', altText: 'Ocean Blue Jersey', width: 1333, height: 2000 },
      { id: 'img-ocean-blue-jersey-6', url: '/images/products/ocean-blue-jersey/ocean-blue-jersey6.jpg', altText: 'Ocean Blue Jersey', width: 1333, height: 2000 },
    ]},
    variants: sizes('030', '85.00'),
    priceRange: { minVariantPrice: { amount: '85.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['jersey', 'training', 'short-sleeve', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_032', handle: 'black-bib-shorts', title: 'Black Bib Shorts',
    description: 'Built for the hours you put in before race day, delivering performance-level compression in a fabric engineered for comfort over longer efforts — supportive enough to perform, forgiving enough to train in day after day.',
    bullets: [
      'Performance compression fabric for sustained comfort on long efforts',
      'Laser-cut grippers with seamless ends',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Black Bib Shorts | Summer 2026 Training Bib Shorts | Proton Lab',
      description: 'Performance compression, Elastic Interface® chamois and laser-cut grippers. The Black Bib Shorts from the Proton Lab Summer 2026 collection.',
      keywords: 'black bib shorts, summer cycling shorts, training bib shorts, performance bib shorts, elastic interface chamois, premium cycling shorts UK',
    },
    featuredImage: { id: 'img-black-bib-shorts-1', url: '/images/products/black-bib-shorts/black-bib-shorts1.jpg', altText: 'Black Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-black-bib-shorts-1', url: '/images/products/black-bib-shorts/black-bib-shorts1.jpg', altText: 'Black Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-black-bib-shorts-2', url: '/images/products/black-bib-shorts/black-bib-shorts2.jpg', altText: 'Black Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-black-bib-shorts-3', url: '/images/products/black-bib-shorts/black-bib-shorts3.jpg', altText: 'Black Bib Shorts', width: 1731, height: 2164 },
      { id: 'img-black-bib-shorts-4', url: '/images/products/black-bib-shorts/black-bib-shorts4.jpg', altText: 'Black Bib Shorts', width: 1622, height: 2028 },
    ]},
    variants: sizes('032', '100.00'),
    priceRange: { minVariantPrice: { amount: '100.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['shorts', 'training', 'bib', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_033', handle: 'granite-bib-shorts', title: 'Granite Bib Shorts',
    description: 'Built for the hours you put in before race day, delivering performance-level compression in a fabric engineered for comfort over longer efforts — supportive enough to perform, forgiving enough to train in day after day.',
    bullets: [
      'Performance compression fabric for sustained comfort on long efforts',
      'Laser-cut grippers with seamless ends',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'Granite Bib Shorts | Summer 2026 Training Bib Shorts | Proton Lab',
      description: 'Performance compression, Elastic Interface® chamois and laser-cut grippers. The Granite Bib Shorts from the Proton Lab Summer 2026 collection.',
      keywords: 'granite bib shorts, grey cycling shorts, summer cycling shorts, training bib shorts, performance bib shorts, premium cycling shorts UK',
    },
    featuredImage: { id: 'img-granite-bib-shorts-1', url: '/images/products/granite-bib-shorts/granite-bib-shorts1.jpg', altText: 'Granite Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-granite-bib-shorts-1', url: '/images/products/granite-bib-shorts/granite-bib-shorts1.jpg', altText: 'Granite Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-granite-bib-shorts-2', url: '/images/products/granite-bib-shorts/granite-bib-shorts2.jpg', altText: 'Granite Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-granite-bib-shorts-3', url: '/images/products/granite-bib-shorts/granite-bib-shorts3.jpg', altText: 'Granite Bib Shorts', width: 2294, height: 2868 },
      { id: 'img-granite-bib-shorts-4', url: '/images/products/granite-bib-shorts/granite-bib-shorts4.jpg', altText: 'Granite Bib Shorts', width: 2047, height: 3071 },
    ]},
    variants: sizes('033', '100.00'),
    priceRange: { minVariantPrice: { amount: '100.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['shorts', 'training', 'bib', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_034', handle: 'white-bib-shorts', title: 'White Bib Shorts',
    description: 'Built for the hours you put in before race day, delivering performance-level compression in a fabric engineered for comfort over longer efforts — supportive enough to perform, forgiving enough to train in day after day.',
    bullets: [
      'Performance compression fabric for sustained comfort on long efforts',
      'Laser-cut grippers with seamless ends',
      'Elastic Interface® chamois',
      'Breathable Italian Miti fabric construction',
      'Designed and developed by riders, for the demands of daily training',
    ],
    seo: {
      title: 'White Bib Shorts | Summer 2026 Training Bib Shorts | Proton Lab',
      description: 'Performance compression, Elastic Interface® chamois and laser-cut grippers. The White Bib Shorts from the Proton Lab Summer 2026 collection.',
      keywords: 'white bib shorts, summer cycling shorts, training bib shorts, performance bib shorts, elastic interface chamois, premium cycling shorts UK',
    },
    featuredImage: { id: 'img-white-bib-shorts-1', url: '/images/products/white-bib-shorts/white-bib-shorts1.jpg', altText: 'White Bib Shorts', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-white-bib-shorts-1', url: '/images/products/white-bib-shorts/white-bib-shorts1.jpg', altText: 'White Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-white-bib-shorts-2', url: '/images/products/white-bib-shorts/white-bib-shorts2.jpg', altText: 'White Bib Shorts', width: 1333, height: 2000 },
      { id: 'img-white-bib-shorts-3', url: '/images/products/white-bib-shorts/white-bib-shorts3.jpg?v=2', altText: 'White Bib Shorts', width: 1829, height: 2286 },
      { id: 'img-white-bib-shorts-4', url: '/images/products/white-bib-shorts/white-bib-shorts4.jpg', altText: 'White Bib Shorts', width: 1817, height: 2271 },
    ]},
    variants: sizes('034', '100.00'),
    priceRange: { minVariantPrice: { amount: '100.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['shorts', 'training', 'bib', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_035', handle: 'white-cotton-socks', title: 'White Cotton Socks',
    description: 'A summer essential. The White Cotton Socks bring everyday comfort to the collection — a soft cotton-blend construction with a clean white finish that pairs with every kit, on the bike and off it.',
    bullets: [
      'Soft cotton-blend construction for all-day comfort',
      'Clean white colourway to match any kit',
      'Designed and developed by riders, for every ride',
    ],
    seo: {
      title: 'White Cotton Cycling Socks | Summer 2026 | Proton Lab',
      description: 'Soft cotton-blend construction in a clean white finish. The White Cotton Socks from the Proton Lab Summer 2026 collection.',
      keywords: 'white cotton cycling socks, summer cycling socks, cotton cycling socks, custom cycling socks, premium cycling socks UK',
    },
    featuredImage: { id: 'img-white-cotton-socks-1', url: '/images/products/white-cotton-socks/white-cotton-socks1.jpg', altText: 'White Cotton Socks', width: 638, height: 851 },
    images: { nodes: [
      { id: 'img-white-cotton-socks-1', url: '/images/products/white-cotton-socks/white-cotton-socks1.jpg', altText: 'White Cotton Socks', width: 638, height: 851 },
      { id: 'img-white-cotton-socks-2', url: '/images/products/white-cotton-socks/white-cotton-socks2.jpg', altText: 'White Cotton Socks', width: 1332, height: 1776 },
    ]},
    variants: footSizes('035', '12.00'),
    priceRange: { minVariantPrice: { amount: '12.00', currencyCode: 'GBP' } },
    ...col('summer-2026', 'Summer 2026'), tags: ['accessories', 'socks', 'summer-2026'], availableForSale: true,
  },
  {
    id: 'prod_036', handle: 'ss-running-tee', title: 'SS Running Tee',
    description: 'Lightweight, breathable, and cut to move. Moisture-wicking performance fabric and an athletic fit that allows for comfort and performance.',
    bullets: [
      'Moisture-wicking performance fabric',
      'Athletic fit',
      'Breathable lightweight construction',
      'Flatlock seams for chafe-free comfort',
      'Designed and developed by athletes, for the demands of daily training',
    ],
    seo: {
      title: 'SS Running Tee | Performance Running Top | Proton Lab',
      description: 'Moisture-wicking fabric and an athletic fit. The Proton Lab SS Running Tee is built for the miles that matter, on the road or the track.',
      keywords: 'running tee, performance running top, short sleeve running shirt, custom running kit, club running top, breathable running tee UK',
    },
    featuredImage: img('ss-running-tee'), images: { nodes: [img('ss-running-tee')] },
    variants: garmentSizes('036', '30.00'),
    priceRange: { minVariantPrice: { amount: '30.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['running', 'short-sleeve'], availableForSale: true,
  },
  {
    id: 'prod_037', handle: 'running-singlet', title: 'Running Singlet',
    description: 'Made for fast days. The Running Singlet is stripped back to the essentials — ultralight breathable fabric and a racing cut that keeps you cool when the pace goes up.',
    bullets: [
      'Ultralight breathable fabric',
      'Racing cut',
      'Moisture-wicking construction',
      'Flatlock seams for chafe-free comfort',
      'Designed and developed by athletes, for race day and hot-weather training',
    ],
    seo: {
      title: 'Running Singlet | Racing Vest | Proton Lab',
      description: 'Ultralight and breathable. The Proton Lab Running Singlet is built for race day — a racing cut that keeps you cool when the pace goes up.',
      keywords: 'running singlet, racing vest, running vest, custom running kit, club running singlet, lightweight running vest UK',
    },
    featuredImage: img('running-singlet'), images: { nodes: [img('running-singlet')] },
    variants: garmentSizes('037', '30.00'),
    priceRange: { minVariantPrice: { amount: '30.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['running', 'singlet'], availableForSale: true,
  },
  {
    id: 'prod_039', handle: 'aero-overshoes', title: 'Aero Overshoes',
    description: 'Low-profile aero overshoes that smooth the airflow over your shoes and keep road spray and wind chill off your feet. Stretch knit upper with reinforced cleat and heel openings. Sized by shoe size: S 36–38, M 38–42, L 42–45, XL 45–47 (EU).',
    bullets: [
      'Aero stretch-knit upper that smooths airflow over the shoe',
      'Reinforced cleat and heel openings',
      'Sized S–XL by EU shoe size',
    ],
    seo: {
      title: 'Aero Cycling Overshoes | Race Day Overshoes | Proton Lab',
      description: 'Low-profile aero knit overshoes with reinforced cleat and heel openings. The Proton Lab Aero Overshoes keep spray and wind chill off your feet at race pace.',
      keywords: 'aero overshoes, aero cycling overshoes, race overshoes, custom overshoes, cycling shoe covers UK',
    },
    featuredImage: img('aero-overshoes'), images: { nodes: [img('aero-overshoes')] },
    variants: footSizes('039', '30.00'),
    priceRange: { minVariantPrice: { amount: '30.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['accessories', 'overshoes', 'aero', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_040', handle: 'rain-overshoes', title: 'Rain Overshoes',
    description: 'Waterproof overshoes for wet training days. A taped, water-resistant outer with a fleece-lined interior, full-length rear zip and reflective trim. Sized by shoe size: S 36–38, M 38–42, L 42–45, XL 45–47 (EU).',
    bullets: [
      'Taped waterproof outer',
      'Fleece-lined interior for warmth',
      'Full-length rear zip and reflective trim',
      'Sized S–XL by EU shoe size',
    ],
    seo: {
      title: 'Rain Cycling Overshoes | Waterproof Overshoes | Proton Lab',
      description: 'Taped waterproof outer, fleece lining and a full-length rear zip. The Proton Lab Rain Overshoes keep training feet dry and warm.',
      keywords: 'rain overshoes, waterproof cycling overshoes, winter overshoes, custom overshoes, cycling shoe covers UK',
    },
    featuredImage: img('rain-overshoes'), images: { nodes: [img('rain-overshoes')] },
    variants: footSizes('040', '40.00'),
    priceRange: { minVariantPrice: { amount: '40.00', currencyCode: 'GBP' } },
    ...col('training', 'Training'), tags: ['accessories', 'overshoes', 'rain', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_041', handle: 'ss-roadsuit-champs', title: 'SS Roadsuit — Champs Edition',
    description: "The Roadsuit in a champion's colours. The same highly breathable construction, butterfly zip and Elastic Interface® chamois as the SS Roadsuit, with national or regional champion bands worked into the club design — for the rider who has earned them.",
    bullets: [
      'Champion bands and colours worked into the club design',
      'Highly breathable fabric construction for sustained comfort over long race efforts',
      'Butterfly zip — opens fully for ease of use on and off the bike',
      'Race-fit',
      'Elastic Interface® chamois',
      '2 rear pockets',
    ],
    seo: {
      title: 'Champion Edition Road Skinsuit | Proton Lab',
      description: "The Proton Lab Roadsuit with champion bands worked into a club design — breathable construction, butterfly zip and Elastic Interface® chamois.",
      keywords: 'champion skinsuit, national champion skinsuit, custom champion kit, road race skinsuit, premium skinsuit UK',
    },
    featuredImage: { id: 'img-ss-roadsuit-champs-1', url: '/images/products/ss-roadsuit/ss-roadsuit1.jpg?v=4', altText: 'SS Roadsuit — Champs Edition', width: 1333, height: 2000 },
    images: { nodes: [
      { id: 'img-ss-roadsuit-champs-1', url: '/images/products/ss-roadsuit/ss-roadsuit1.jpg?v=4', altText: 'SS Roadsuit — Champs Edition', width: 1333, height: 2000 },
      { id: 'img-ss-roadsuit-champs-2', url: '/images/products/ss-roadsuit/ss-roadsuit2.jpg?v=4', altText: 'SS Roadsuit — Champs Edition', width: 1333, height: 2000 },
      { id: 'img-ss-roadsuit-champs-3', url: '/images/products/ss-roadsuit/ss-roadsuit3.jpg?v=3', altText: 'SS Roadsuit — Champs Edition', width: 1333, height: 2000 },
    ]},
    variants: garmentSizes('041', '175.00'),
    priceRange: { minVariantPrice: { amount: '175.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['skinsuit', 'race', 'aero', 'champion', 'moq-10'], availableForSale: true,
  },
  {
    id: 'prod_042', handle: 'ss-gravelsuit', title: 'SS Gravelsuit',
    description: 'Our Roadsuit, adapted for long gravel race days. A mesh rear pouch carries a standard hydration reservoir and extra cargo pockets give you room for food and spares, with the race-fit performance you expect from our roadsuits.',
    bullets: [
      'Built on the SS Roadsuit, adapted for long gravel race days',
      'Mesh rear pouch that carries a standard hydration reservoir',
      'Extra cargo pockets for food and spares',
      'Highly breathable fabric construction',
      'Butterfly zip — opens fully for ease of use on and off the bike',
      'Race-fit',
      'Elastic Interface® chamois',
    ],
    seo: {
      title: 'Gravel Skinsuit | Gravel Race Suit | Proton Lab',
      description: 'Our Roadsuit adapted for long gravel race days: a mesh rear pouch for a standard hydration reservoir, extra cargo pockets and the same race fit.',
      keywords: 'gravel skinsuit, gravel race suit, gravelsuit, hydration skinsuit, custom gravel kit, gravel racing skinsuit UK',
    },
    featuredImage: img('ss-gravelsuit'), images: { nodes: [img('ss-gravelsuit')] },
    variants: garmentSizes('042', '160.00'),
    priceRange: { minVariantPrice: { amount: '160.00', currencyCode: 'GBP' } },
    ...col('race', 'Race'), tags: ['skinsuit', 'race', 'gravel'], availableForSale: true,
  },
]
