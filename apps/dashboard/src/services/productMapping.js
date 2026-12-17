// Converts between the storefront admin API's product shape and the dashboard form's shape.

import { getProductType } from '../views/catalog/products/productTypes'

const toNumber = v => {
  const n = parseFloat(v)
  
return Number.isFinite(n) ? n : 0
}

/** The "-12%" tag shoppers see, or null when the old price is empty or not higher than the price. */
export function percentOff(price, oldPrice) {
  const now = toNumber(price)
  const was = toNumber(oldPrice)

  return now > 0 && was > now ? Math.max(1, Math.round((1 - now / was) * 100)) : null
}

/** API product (list row or detail) → the shape the dashboard UI uses. */
export function fromApiProduct(p) {
  const apiImages = [...(p.images ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const primary = apiImages.filter(i => i.isPrimary)
  const ordered = [...primary, ...apiImages.filter(i => !i.isPrimary)]
  const apiVariants = p.variants ?? []
  const first = apiVariants.find(v => v.isDefault) ?? apiVariants[0]
  const onlyDefault = apiVariants.length === 1 && apiVariants[0].title === 'Default'

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    description: p.description ?? '',
    status: p.status,
    price: toNumber(p.priceAmount ?? p.price_amount),
    comparePrice: p.compareAtAmount ? toNumber(p.compareAtAmount) : 0,
    sku: first?.sku ?? '',
    stock: first?.inventoryQuantity ?? 0,
    material: p.material ?? '',
    isNew: p.label === 'NEW IN',
    percentOff: percentOff(p.priceAmount ?? p.price_amount, p.compareAtAmount),
    images: ordered.length
      ? ordered.map(i => ({ url: i.url, publicId: i.storagePath ?? null }))
      : p.primaryImageUrl
        ? [{ url: p.primaryImageUrl, publicId: null }]
        : [],
    variants: onlyDefault
      ? []
      : apiVariants.map(v => ({ id: v.id, sku: v.sku, size: v.title, price: toNumber(v.priceAmount), stock: v.inventoryQuantity ?? 0 })),
    rating: 0,
    reviewCount: 0,
    categoryId: p.categoryId ?? null,
    collectionIds: p.collectionIds ?? [],
    productType: p.productType ?? null,
    optionLabel: p.optionLabel ?? '',
    specs: p.specs && typeof p.specs === 'object' ? p.specs : {},
    frames: framesFromAddons(p.addons),
    createdAt: p.createdAt ?? p.created_at ?? new Date().toISOString(),
    updatedAt: p.updatedAt ?? p.updated_at ?? new Date().toISOString()
  }
}

/** The Frame add-on group → editable rows: `{ label, prices: { sizeTitle: '800' } }`. */
function framesFromAddons(addons) {
  const group = Array.isArray(addons) ? addons.find(g => g?.group === 'Frame') ?? addons[0] : null
  if (!group?.options) return []

  return group.options.map(o => ({
    label: o.label ?? '',
    prices: Object.fromEntries(Object.entries(o.prices ?? {}).map(([size, price]) => [size, String(price)]))
  }))
}

/**
 * Frame rows → the Frame add-on group. Only prices for sizes the product still has are kept; an empty
 * cell means "not offered in that size", and a frame with no prices at all is included in every size.
 */
export function framesToAddons(frames, sizeTitles) {
  const sizes = new Set(sizeTitles)
  const options = (frames ?? [])
    .filter(f => f.label && f.label.trim())
    .map(f => ({
      label: f.label.trim(),
      prices: Object.fromEntries(
        Object.entries(f.prices ?? {})
          .filter(([size, price]) => sizes.has(size) && String(price).trim() !== '' && Number.isFinite(Number(price)))
          .map(([size, price]) => [size, Number(price)])
      )
    }))

  return options.length ? [{ group: 'Frame', required: true, options }] : []
}

/** Sizes a frame can be priced for: the size rows, or "Default" when the product has none. */
export function sizeTitlesOf(variants) {
  const titles = (variants ?? []).map(v => (v.size ?? '').trim()).filter(Boolean)

  return titles.length ? titles : ['Default']
}

/**
 * Form values + extra state → the API body.
 * `images` are already-uploaded `{ url, publicId }` in display order; the first is primary.
 */
export function toApiPayload(form, { collectionIds, variants, images, attributes }) {
  return {
    ...(attributes ? attributesPayload(attributes, variants) : {}),
    name: form.name,
    description: form.description || null,
    status: form.status,
    priceAmount: toNumber(form.price),
    compareAtAmount: toNumber(form.comparePrice),
    material: form.material || null,
    ...(typeof form.isNew === 'boolean' ? { isNew: form.isNew } : {}),
    sku: form.sku,
    stock: Math.trunc(toNumber(form.stock)),
    categoryId: form.categoryId || null,
    collectionIds,
    variants: variants
      .filter(v => v.size)
      .map(v => ({
        title: v.size,
        priceAmount: toNumber(v.price),
        inventoryQuantity: Math.trunc(toNumber(v.stock)),
        ...(v.sku ? { sku: v.sku } : {})
      })),
    images: images.map((img, i) => ({ url: img.url, publicId: img.publicId ?? null, isPrimary: i === 0 }))
  }
}

function attributesPayload({ productType, optionLabel, specs, frames }, variants) {
  const type = getProductType(productType)
  const keys = new Set(type.specs.map(f => f.key))

  return {
    productType: type.key,
    optionLabel: optionLabel && optionLabel.trim() ? optionLabel.trim() : null,
    specs: Object.fromEntries(Object.entries(specs ?? {}).filter(([key]) => keys.has(key)).map(([key, value]) => [key, String(value ?? '')])),
    addons: type.addonGroups.includes('Frame') ? framesToAddons(frames, sizeTitlesOf(variants)) : []
  }
}
