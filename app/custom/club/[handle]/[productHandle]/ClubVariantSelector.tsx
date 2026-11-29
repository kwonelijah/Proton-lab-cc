'use client'

import { useEffect, useState } from 'react'
import type { ProductVariant } from '@/types/product'
import Button from '@/components/ui/Button'
import { useCartStore } from '@/stores/cart'
import { trackMetaEvent, parsePrice } from '@/lib/meta'
import { trackGaEvent } from '@/lib/ga'

interface Props {
  variants: ProductVariant[]
  productHandle: string
  productName: string
  clubHandle: string
  clubName: string
  price: string
  // Colourway/trim note — appended to the size so it reaches Stripe metadata
  // and the order emails, and keeps cart lines distinct across colourways
  // that share one catalogue handle.
  variant?: string
  // Show the Men's / Women's fit choice above the sizes. Off for unisex
  // accessories (socks, mitts, warmers, buff).
  showFit?: boolean
  // Club-wide fixed fit (data/clubs.ts `fixedFit`): the Men's / Women's row
  // is hidden and this fit is recorded on every fitted garment instead.
  fixedFit?: Fit
  // Required build choices from the club product (data/clubs.ts `options`),
  // e.g. Team: Elite / Dev and Length: Regular / Long +2cm. No defaults; each
  // chosen value is appended to the size as " — <value>", so the dashboard,
  // Sizes CSV and emails treat each combination as its own production line.
  options?: { label: string; values: string[] }[]
}

export type Fit = "Men's" | "Women's"
const FITS: Fit[] = ["Men's", "Women's"]

export default function ClubVariantSelector({ variants, productHandle, productName, clubHandle, clubName, price, variant, showFit = true, fixedFit, options = [] }: Props) {
  // No default size — 2XS sits first on made-to-order garments, so a
  // preselected first variant would silently order the smallest cut.
  const [selectedId, setSelectedId] = useState<string | null>(null)
  // No default fit — the customer must choose, so a women's order can't
  // slip through as men's cut by accident.
  const [fit, setFit] = useState<Fit | null>(null)
  // LS Speedsuit only: the clear race-number pocket is a build option the
  // factory needs — required, no default, carried on the size string.
  const hasPocketOption = productHandle === 'ls-speedsuit'
  const [pocket, setPocket] = useState<'With' | 'Without' | null>(null)
  const [picks, setPicks] = useState<Record<string, string>>({})
  const [added, setAdded] = useState(false)
  const { addItem, openCart } = useCartStore()

  const selected = variants.find(v => v.id === selectedId)
  const baseSize = selected?.selectedOptions.find(o => o.name === 'Size')?.value ?? selected?.title ?? ''
  // Fit is prefixed onto the size (e.g. "Women's M") so it reaches Stripe
  // metadata, the order emails and the dashboard alongside the size.
  const askFit = showFit && !fixedFit
  const chosenFit = showFit ? (fixedFit ?? fit) : null
  const fitSize = chosenFit ? `${chosenFit} ${baseSize}` : baseSize
  const variantSize = [fitSize, variant, ...options.map(o => picks[o.label])]
    .filter(Boolean)
    .join(' — ')
  const sizeLabel = hasPocketOption && pocket
    ? `${variantSize} — ${pocket === 'With' ? 'Clear Race Number Pocket' : 'No Race Number Pocket'}`
    : variantSize
  const needsFit = askFit && !fit
  const missingOption = options.find(o => !picks[o.label])
  const needsPocket = hasPocketOption && !pocket
  const needsSize = !selected

  // Meta Pixel: club product page viewed
  useEffect(() => {
    trackMetaEvent('ViewContent', {
      content_ids: [productHandle],
      content_name: `${clubName} — ${productName}`,
      content_type: 'product',
      content_category: 'club-shop',
      currency: 'GBP',
      value: parsePrice(price),
    })
    trackGaEvent('view_item', {
      currency: 'GBP',
      value: parsePrice(price),
      items: [
        {
          item_id: productHandle,
          item_name: `${clubName} — ${productName}`,
          item_category: 'club-shop',
          price: parsePrice(price),
          quantity: 1,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productHandle])

  function handleAddToCart() {
    if (!selected || needsFit || needsPocket || missingOption) return
    addItem({ clubHandle, clubName, productHandle, productName, size: sizeLabel, price })
    trackMetaEvent('AddToCart', {
      content_ids: [productHandle],
      content_name: `${clubName} — ${productName}`,
      content_type: 'product',
      content_category: 'club-shop',
      currency: 'GBP',
      value: parsePrice(price),
    })
    trackGaEvent('add_to_cart', {
      currency: 'GBP',
      value: parsePrice(price),
      items: [
        {
          item_id: productHandle,
          item_name: `${clubName} — ${productName}`,
          item_category: 'club-shop',
          price: parsePrice(price),
          quantity: 1,
        },
      ],
    })
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="space-y-6">
      {/* Required build choices — e.g. Team (Elite / Dev), Length */}
      {options.map(o => (
        <div key={o.label}>
          <p className="text-[10px] uppercase tracking-widest text-proton-grey mb-3">{o.label}</p>
          <div className="flex flex-wrap gap-2">
            {o.values.map(v => {
              const isSelected = picks[o.label] === v
              return (
                <button
                  key={v}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => { setPicks(prev => ({ ...prev, [o.label]: v })); setAdded(false) }}
                  className={`h-11 px-5 border text-xs uppercase tracking-widest transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-proton-black focus-visible:ring-offset-2 ${
                    isSelected
                      ? 'bg-proton-black text-proton-white border-proton-black'
                      : 'bg-transparent text-proton-black border-proton-mid hover:border-proton-black'
                  }`}
                >
                  {v}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      {/* Fit selector — Men's / Women's */}
      {askFit && (
        <div>
          <p className="text-[10px] uppercase tracking-widest text-proton-grey mb-3">Fit</p>
          <div className="flex flex-wrap gap-2">
            {FITS.map(f => {
              const isSelected = fit === f
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => { setFit(f); setAdded(false) }}
                  className={`h-11 px-5 border text-xs uppercase tracking-widest transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-proton-black focus-visible:ring-offset-2 ${
                    isSelected
                      ? 'bg-proton-black text-proton-white border-proton-black'
                      : 'bg-transparent text-proton-black border-proton-mid hover:border-proton-black'
                  }`}
                >
                  {f}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Clear race-number pocket — LS Speedsuit build option */}
      {hasPocketOption && (
        <div>
          <p className="text-[10px] uppercase tracking-widest text-proton-grey mb-3">Clear Race Number Pocket</p>
          <div className="flex flex-wrap gap-2">
            {(['With', 'Without'] as const).map(p => {
              const isSelected = pocket === p
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => { setPocket(p); setAdded(false) }}
                  className={`h-11 px-5 border text-xs uppercase tracking-widest transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-proton-black focus-visible:ring-offset-2 ${
                    isSelected
                      ? 'bg-proton-black text-proton-white border-proton-black'
                      : 'bg-transparent text-proton-black border-proton-mid hover:border-proton-black'
                  }`}
                >
                  {p}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Size selector */}
      <div>
        <p className="text-[10px] uppercase tracking-widest text-proton-grey mb-3">Size</p>
        <div className="flex flex-wrap gap-2">
          {variants.map(variant => {
            const isSelected = variant.id === selectedId
            const label = variant.selectedOptions.find(o => o.name === 'Size')?.value ?? variant.title
            return (
              <button
                key={variant.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => { setSelectedId(variant.id); setAdded(false) }}
                className={`min-w-[3rem] h-11 px-3 border text-xs uppercase tracking-widest transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-proton-black focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'bg-proton-black text-proton-white border-proton-black'
                    : 'bg-transparent text-proton-black border-proton-mid hover:border-proton-black'
                }`}
              >
                {label}
              </button>
            )
          })}
        </div>
      </div>

      <div className="space-y-3">
        <Button
          variant="primary"
          size="lg"
          className="w-full justify-center"
          onClick={handleAddToCart}
          disabled={!selected || needsFit || needsPocket || !!missingOption}
        >
          {added ? 'Added to Cart' : missingOption ? `Select ${missingOption.values.join(' or ')}` : needsFit ? "Select Men's or Women's" : needsPocket ? 'Select Race Number Pocket' : needsSize ? 'Select a Size' : 'Add to Cart'}
        </Button>

        {added && (
          <button
            onClick={openCart}
            className="w-full text-center text-[10px] uppercase tracking-widest text-proton-grey underline underline-offset-4 hover:text-proton-black transition-colors duration-200"
          >
            View Cart
          </button>
        )}
      </div>
    </div>
  )
}
