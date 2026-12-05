# Product attributes, frame add-ons and a home promo banner

Date: 2026-12-03
Status: draft, waiting for approval

## Why

Products should show the choices and details that fit what they are, the way Bareeze Home, Somis and
Desenio do: a bed size for bedding, a print size and a frame for wall art, and a clear spec list
(fabric, what's included, material, hanging, care). Today most products show no choices at all and
almost no specs, so the catalogue looks thin and customers have to ask. The owner also wants a
promotional banner on the home page to push sales and offers.

## What exists today

- `products` has `material` and `color` (1 and 3 of 110 filled). No other spec fields.
- `product_variants` holds a `title`, price and stock per variant, and checkout already prices every
  line from the variant it buys (`pickVariant` in `app/api/checkout/_checkout-helpers.ts`).
- The dashboard product form (`apps/dashboard/src/views/catalog/products/ProductForm.js`) edits
  "size variants" (size, price, stock) and a material select.
- The product page (`components/product/product-experience.tsx`) ignores variants. Sizes are
  hard-coded for three slugs (Khaise, silk sheet set, bed in a bag), including a hard-coded Rs 18,000
  price for Khaise Double, and a hard-coded "bed in a bag" bundle.
- Cart lines are keyed by `slug + size` and stored in localStorage.
- The home page is a list of typed sections stored in the CMS and edited in the dashboard under
  Settings → Storefront → Home (`packages/validation/src/cms.ts` lists the section types).

## Goals

1. Every product has a **product type** that decides which choices it offers and which spec fields
   the dashboard asks for.
2. **Size** (or another main option, like Set for bedding) stays a priced variant with its own stock.
3. **Frame** is a priced add-on chosen on top of the size (approach B, chosen by the owner).
4. The product page shows real variants, the add-on choice and a spec list, and the price updates as
   the customer chooses.
5. Cart, checkout, order, dashboard order view and the customer's account all carry the chosen
   size and frame, and checkout prices both from the database.
6. A promotional banner section on the home page, edited from the dashboard.

## Non-goals

- No colour swatches, image-per-variant or variant photos in this round.
- No category filters (by size, frame, orientation) on collection pages in this round.
- No stock tracking for frames (accepted trade-off of approach B).
- No countdown timers.

## Anti-goals

- The browser must never decide a price. A tampered cart must not get a cheaper size or frame.
- No hard-coded product slugs or prices in the product page after this change.
- No destructive change to live data: only new nullable columns and new section types.

## Approaches considered

- **A. Real combinations (Size × Frame as variants).** Exact price and stock per combination, but
  many rows to enter per product.
- **B. Size as variants, frame as a priced add-on.** Fewer rows, no frame stock. **Chosen by the
  owner.**
- **C. Frames as separate products in the cart.** Simplest data, clumsy for ready-to-hang pieces.

## Design

### Product types (defined in code)

A shared module (`packages/domain/src/catalog/product-types.ts`) defines each type:

| Type | Main option (variant) | Add-ons | Spec fields |
|---|---|---|---|
| Bedding & linen | Set / Size | — | Fabric, Thread count / GSM, Size per piece, Includes, Care |
| Wall art | Size | Frame | Material, Print / finish, Thickness, Orientation, Hanging, Ready to hang |
| Wall clock | Size | — | Material, Diameter, Movement, Battery, Hanging |
| Mirror | Size | — | Frame material, Glass, Dimensions, Hanging |
| Furniture | Size | — | Material, Finish, Dimensions (W × D × H), Assembly, Weight capacity |
| Lighting | Size | — | Material, Bulb / LED, Power, Dimensions, Cord length |
| Décor & gifts | Size | — | Material, Dimensions, Includes, Care |

Each spec field has a key, a label and an optional hint. The type is chosen per product in the
dashboard; new products default it from their category (a small map from category slug to type,
falling back to Décor & gifts).

### Data (additive migration on the live database, applied only after approval)

- `products.product_type text` — one of the type keys, nullable (null reads as Décor & gifts).
- `products.specs jsonb not null default '{}'` — `{ fieldKey: "value" }` for that type's fields.
  The existing `material` and `color` columns stay and keep working.
- `products.option_label text` — what the main option is called on the page, for example "Size" or
  "Set". Null reads as "Size".
- `products.addons jsonb not null default '[]'` — for this round one group. A frame's price
  depends on the size (owner's decision), so each option carries a price per variant title:
  `[{ "group": "Frame", "required": true, "options": [
  { "label": "No frame", "prices": {} },
  { "label": "Black", "prices": { "12x16 in": 800, "16x20 in": 1200, "24x36 in": 1800 } } ] }]`.
  A missing price for a size means that frame is not offered in that size; "No frame" with empty
  prices is free in every size.
- `order_items.addons jsonb` — the chosen add-ons with the price charged, for example
  `[{ "group": "Frame", "label": "Black", "price": 1200 }]`.
- Variant titles become the option value shown to customers (for example `16x20 in`). The existing
  "Default" variant of single-option products keeps meaning "no choice to make".

### Product page

- Reads `variants` (active, sorted) instead of hard-coded sizes. If a product has one variant, no
  picker shows. The option is labelled with `option_label`.
- Shows the Frame add-on as a row of choices with their price for the selected size
  ("Black +Rs 1,200"). Frames not offered in that size are hidden; if the selected frame is not
  offered in a newly chosen size, the choice falls back to the first offered frame.
- Price shown = selected variant price + selected add-on prices; compare-at uses the variant's.
- The Khaise/silk/bed-in-a-bag special cases and the hard-coded bundle are removed; their real
  variants already exist in the database with the right prices.
- A "Details" list renders the product's specs with the type's labels, skipping empty fields.

### Cart and checkout

- Cart line key = product slug + variant title + add-on choices, so the same print in two frames
  is two lines. Stored shape adds `addons: { group, label }[]` (labels only; no prices trusted).
- Checkout request sends `size` (variant title) and `addons` per line. The server finds the
  variant with `pickVariant`, then finds each add-on in `products.addons` by group and label and reads its
  price for that variant's title. A line whose add-on no longer exists, or is not offered in that
  size, is rejected (409, same message style as today). A required group with no choice is rejected. Unit price =
  variant price + add-on prices. Order items store `addons`.
- Old carts in localStorage without `addons` keep working (no add-ons).

### Dashboard

- Product form: a Product type select; a spec section that renders that type's fields; an "Option
  name" field above the size variants; for types with add-ons, a Frame price table: one row per frame,
  one price column per size variant (empty cell = not offered in that size), rows reorderable.
- Product API (`_product-input.ts`, `_product-save.ts`) accepts and saves the new fields.
- Order view, packing slip and print invoice show the chosen frame under the item name.

### Customer account and tracking

- Order item lines show the frame next to the size ("16x20 in · Black frame · Qty 1").

### Home promo banner

- New section type `promo_banner` in `SECTION_TYPES` with: eyebrow (optional), headline, body
  (optional), button label + link, image, optional discount code (shown with a copy button),
  optional end date (the section hides itself after it), and a tone (light / dark).
- Rendered as a wide image-and-text band between existing sections, placed where the owner adds it
  in the home editor. Follows the bag/checkout visual system (warm neutral, pill button, Playfair
  headline, no emoji).
- The dashboard home editor gets the form for this section type.

## Constraints

- Live Supabase only; the migration is written as a new file in `supabase/migrations` and applied
  only after the owner approves it. Test writes to live need the owner's OK.
- Next.js version in this repo differs from common knowledge; read `node_modules/next/dist/docs/`
  before touching routing or data APIs.
- No commits unless the owner asks.

## Decisions

1. Answered: a frame's price varies by size.
2. Builder's call: the promo banner ships as a section type with no live content. The owner writes
   the first banner (offer, code, end date, link) in the dashboard home editor.

## Left to the builder

- Exact spec field list wording and hints per type.
- Category-slug → product-type default map.
- Component structure on the product page, as long as the page keeps its current look.
- Tests: unit tests for add-on pricing and cart keys; checkout tests for tampered add-ons.

## Addendum: attribute library (approved 2026-12-03)

The owner defines attribute values once per product type, then picks them on each product.

- **Where:** a new dashboard page, Catalog → Attributes. Tabs by product type; for each type, lists for
  Sizes, Frames (wall art only) and every spec field of that type (Material, Orientation, Movement…).
- **Storage:** the existing `settings` key/value table, key `catalog.attributes`, value
  `{ [typeKey]: { sizes: string[], frames: string[], specs: { [fieldKey]: string[] } } }`. No migration.
  Until the owner saves, a starter library from code is shown (e.g. wall art orientation Portrait /
  Landscape / Square; frames No frame / Black / White / Gold / Natural wood; bedding sizes Single /
  Double / Queen / King).
- **Product form:** shows only the chosen type's attributes. Size names, frame names and spec fields are
  pick lists of that type's values; a value typed that is not on the list is accepted (owner's choice:
  "Add from product form") and saved into the library when the product is saved, in the same
  transaction. Frame prices stay per product. The old fixed Material/Fabric list and fixed size list
  are removed; a product's saved `material` value is kept and still shown on the shop.
- **API:** `GET/PUT /api/admin/attributes` (admin-guarded). PUT replaces the library after validation
  (trimmed, de-duplicated case-insensitively, at most 100 values of 60 chars per list).
