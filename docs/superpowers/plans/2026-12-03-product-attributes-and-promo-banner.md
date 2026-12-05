# Product attributes, frame add-ons and promo banner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every product a type that drives its options and spec fields, sell frames as size-priced add-ons priced on the server, and add a dashboard-edited promo banner section to the home page.

**Architecture:** Product types live in code (`packages/domain`). Four nullable/defaulted columns on `products` and one on `order_items` carry type, specs, option label, add-ons and chosen add-ons. Pure helpers price add-ons; checkout, product page, cart and dashboard all call them. The promo banner is one more CMS section type.

**Tech Stack:** Next.js storefront (TypeScript, CSS modules), Drizzle + live Supabase Postgres, Next.js pages dashboard (JS, MUI), zod v4, vitest.

**Spec:** `docs/superpowers/specs/2026-12-03-product-attributes-and-promo-banner-design.md`

## Global Constraints

- Live Supabase only. The migration file is written in Task 2 but applied only after the owner says yes. Read-only queries on live are fine.
- No destructive DB change: only `add column ... if not exists` with null or a default.
- The browser never decides a price. Cart stores add-on labels only.
- No hard-coded product slugs or prices on the product page.
- Read `apps/storefront/node_modules/next/dist/docs/` before touching routing or data APIs.
- Copy: sentence case, no emoji, no exclamation marks, amounts via `formatRs` from `apps/storefront/lib/money.ts`.
- Commit only when the owner asks (commit steps below are skipped unless asked).

## Review Focus

- A cart line saved before this change (no `addons` field) must still check out at its variant price. → Task 3 test `legacy line without addons`.
- Customer switches size after choosing a frame not offered in the new size → picker falls back to the first offered frame. → Task 5 test via `resolveFrameChoice`.
- Tampered request naming a frame not offered for that size, or omitting a required frame → 409. → Task 3 tests.
- Same print in two frames added to the cart → two separate lines that update and remove independently. → Task 4 test `lineKey`.
- Promo banner past its end date → renders nothing, without a redeploy. → Task 7 test `isPromoLive`.

---

### Task 1: Product types and add-on pricing helpers

**Files:**
- Create: `packages/domain/src/catalog/product-types.ts`
- Create: `packages/domain/src/catalog/addons.ts`
- Modify: `packages/domain/package.json` (exports, if subpaths are listed explicitly)
- Test: `tests/unit/product-types.test.ts`, `tests/unit/addons.test.ts`

**Interfaces:**
- Produces:
  - `type ProductTypeKey = "bedding" | "wall_art" | "wall_clock" | "mirror" | "furniture" | "lighting" | "decor"`
  - `type SpecField = { key: string; label: string; hint?: string }`
  - `type ProductTypeDef = { key: ProductTypeKey; label: string; defaultOptionLabel: string; addonGroups: string[]; specs: SpecField[] }`
  - `PRODUCT_TYPES: Record<ProductTypeKey, ProductTypeDef>` with the table from the spec (bedding option label "Size", wall_art `addonGroups: ["Frame"]`, all others `[]`).
  - `getProductType(key: string | null | undefined): ProductTypeDef` → decor when unknown/null.
  - `defaultTypeForCategory(categorySlug: string | null | undefined): ProductTypeKey`
  - `type AddonOption = { label: string; prices: Record<string, number> }`
  - `type AddonGroup = { group: string; required: boolean; options: AddonOption[] }`
  - `type AddonChoice = { group: string; label: string }`
  - `type PricedAddon = { group: string; label: string; price: number }`
  - `optionsForSize(group: AddonGroup, variantTitle: string): { label: string; price: number }[]` — option offered when `label` has a price for that title, or its `prices` is empty (free in every size).
  - `priceAddons(groups: AddonGroup[], variantTitle: string, choices: AddonChoice[]): { ok: true; addons: PricedAddon[]; total: number } | { ok: false; reason: "unknown" | "not_offered" | "missing_required" }`
  - `resolveFrameChoice(group: AddonGroup, variantTitle: string, current: string | null): string | null` — keeps `current` if offered, else first offered label, else null.
  - `parseAddonGroups(value: unknown): AddonGroup[]` — zod-validated, returns `[]` on bad data.

- [ ] **Step 1: Write failing tests**

```ts
// tests/unit/addons.test.ts
const frame: AddonGroup = { group: "Frame", required: true, options: [
  { label: "No frame", prices: {} },
  { label: "Black", prices: { "12x16 in": 800, "24x36 in": 1800 } },
  { label: "Gold", prices: { "24x36 in": 2400 } },
]};
it("prices a frame for the chosen size", () =>
  expect(priceAddons([frame], "24x36 in", [{ group: "Frame", label: "Gold" }])).toEqual({ ok: true, addons: [{ group: "Frame", label: "Gold", price: 2400 }], total: 2400 }));
it("No frame is free in every size", () => expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "No frame" }])).toMatchObject({ ok: true, total: 0 }));
it("rejects a frame not offered in that size", () => expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "Gold" }])).toEqual({ ok: false, reason: "not_offered" }));
it("rejects an unknown frame", () => expect(priceAddons([frame], "12x16 in", [{ group: "Frame", label: "Pink" }])).toEqual({ ok: false, reason: "unknown" }));
it("rejects a missing required group", () => expect(priceAddons([frame], "12x16 in", [])).toEqual({ ok: false, reason: "missing_required" }));
it("no groups and no choices is free", () => expect(priceAddons([], "Default", [])).toEqual({ ok: true, addons: [], total: 0 }));
it("optionsForSize hides frames without a price", () => expect(optionsForSize(frame, "12x16 in").map((o) => o.label)).toEqual(["No frame", "Black"]));
it("resolveFrameChoice falls back when the size changes", () => expect(resolveFrameChoice(frame, "12x16 in", "Gold")).toBe("No frame"));
it("parseAddonGroups drops bad data", () => expect(parseAddonGroups([{ group: 1 }])).toEqual([]));
// tests/unit/product-types.test.ts
it("unknown type reads as decor", () => expect(getProductType("nope").key).toBe("decor"));
it("wall art offers Frame", () => expect(PRODUCT_TYPES.wall_art.addonGroups).toEqual(["Frame"]));
it("maps clock categories", () => expect(defaultTypeForCategory("wall-clocks")).toBe("wall_clock"));
```

- [ ] **Step 2: Run** `npx vitest run tests/unit/addons.test.ts tests/unit/product-types.test.ts` — expect FAIL (modules missing).
- [ ] **Step 3: Implement both modules.** Category map: slugs containing `clock` → wall_clock; `mirror` → mirror; `bed|sheet|duvet|quilt|comforter|towel|cushion|pillow|linen|curtain|blind|throw|blanket` → bedding; `wall-art|canvas|calligraphy|frame|acrylic|quotes|landscape|couple|name-plate|sign` → wall_art; `table|console|trolley|shel|ottoman|stool|furniture` → furniture; `lamp|led|light` → lighting; else decor.
- [ ] **Step 4: Run tests** — expect PASS.

---

### Task 2: Schema, migration and product DTO

**Files:**
- Create: `supabase/migrations/20261203000100_product_attributes.sql`
- Modify: `packages/db/src/schema/catalog.ts` (products), `packages/db/src/schema/commerce.ts` (orderItems)
- Modify: `packages/types/src/index.ts` (`ProductDto`)
- Modify: `packages/domain/src/catalog/index.ts` (`mapProduct`, `getProductBySlug`)

**Interfaces:**
- Consumes: `ProductTypeKey`, `AddonGroup`, `parseAddonGroups` (Task 1).
- Produces: `ProductDto` gains `productType: ProductTypeKey; optionLabel: string; specs: Record<string, string>; addons: AddonGroup[]`. Drizzle columns `products.productType`, `products.specs`, `products.optionLabel`, `products.addons`, `orderItems.addons`.

- [ ] **Step 1: Write the migration**

```sql
alter table public.products add column if not exists product_type text;
alter table public.products add column if not exists specs jsonb not null default '{}'::jsonb;
alter table public.products add column if not exists option_label text;
alter table public.products add column if not exists addons jsonb not null default '[]'::jsonb;
alter table public.order_items add column if not exists addons jsonb;
alter table public.products add constraint products_product_type_check
  check (product_type is null or product_type in ('bedding','wall_art','wall_clock','mirror','furniture','lighting','decor')) not valid;
```
Check `supabase/migrations/20261127000700_policies_storage.sql` for column-level grants on `products`/`order_items` to `anon`/`authenticated`; if select is granted per column, add grants for the new columns in the same file.

- [ ] **Step 2: Add Drizzle columns** (`jsonb(...).$type<...>()`, names as above).
- [ ] **Step 3: Map in `mapProduct`**: `productType: getProductType(row.productType).key`, `optionLabel: row.optionLabel ?? getProductType(row.productType).defaultOptionLabel`, `specs: row.specs ?? {}`, `addons: parseAddonGroups(row.addons)`. Seed/fallback products get `decor`, `"Size"`, `{}`, `[]`.
- [ ] **Step 4: Typecheck** `npx tsc --noEmit -p apps/storefront` — expect no errors.
- [ ] **Step 5: Ask the owner to approve applying the migration to live; apply with `node --env-file=apps/storefront/.env.local` and a postgres script only after a yes.** Verify with a read-only `information_schema.columns` query.

---

### Task 3: Checkout prices add-ons

**Files:**
- Modify: `apps/storefront/app/api/checkout/_checkout-helpers.ts` (schema)
- Modify: `apps/storefront/app/api/checkout/route.ts` (`priceLines`, order item insert)
- Test: `tests/integration/checkout.test.ts`

**Interfaces:**
- Consumes: `priceAddons`, `parseAddonGroups`, `AddonChoice` (Task 1); `products.addons`, `orderItems.addons` (Task 2).
- Produces: checkout item schema `addons: z.array(z.object({ group: z.string().max(40), label: z.string().max(60) })).max(5).optional().default([])`. `PricedLine` gains `addons: PricedAddon[]`; `unitPrice` = variant price + addon total. Pure helper `priceLine(variant: CatalogVariant, groups: AddonGroup[], choices: AddonChoice[]): { ok: true; unitPrice: number; addons: PricedAddon[] } | { ok: false; reason: ... }` exported from `_checkout-helpers.ts`.

- [ ] **Step 1: Failing tests** in `tests/integration/checkout.test.ts`:
  - `legacy line without addons`: schema parses an item with no `addons` → `addons` equals `[]`.
  - `priceLine adds the frame price`: variant price 4500, Black at size "16x20 in" = 1200 → `unitPrice` 5700.
  - `priceLine rejects a frame not offered in that size` → `{ ok: false, reason: "not_offered" }`.
  - `priceLine rejects a missing required frame` → `reason: "missing_required"`.
- [ ] **Step 2: Run** — expect FAIL.
- [ ] **Step 3: Implement** `priceLine`; in `priceLines` select `products.addons` and call it; on failure throw `CheckoutError` 409 with `"${item.name}" is not available in that frame. Choose another frame to continue.`; insert `addons` into `orderItems` (null when empty). `variantTitle` for the order line stays the size; frame lives in `addons`.
- [ ] **Step 4: Run tests + typecheck** — expect PASS.

---

### Task 4: Cart carries add-ons

**Files:**
- Modify: `apps/storefront/app/cart-context.tsx`
- Modify: `apps/storefront/app/(bare)/cart/cart-client.tsx`, `apps/storefront/components/layout/cart-drawer.tsx`, `apps/storefront/app/(bare)/checkout/checkout-client.tsx`
- Create: `apps/storefront/lib/cart-line.ts`
- Test: `tests/unit/cart-line.test.ts`

**Interfaces:**
- Consumes: `AddonChoice` (Task 1).
- Produces: `CartItem` gains `addons?: AddonChoice[]` and `addonPrice?: number` (display only). `lineKey(slug: string, size: string | undefined, addons: AddonChoice[] | undefined): string` and `describeAddons(addons?: AddonChoice[]): string` ("Black frame") in `lib/cart-line.ts`. `CartItem.id` is set to `lineKey(...)` by `addItem`, so existing `removeItem(id)` / `updateQuantity(id)` keep working. `item.price` stored = variant + addon price for display.

- [ ] **Step 1: Failing tests**: `lineKey("p","16x20 in",[{group:"Frame",label:"Black"}]) !== lineKey("p","16x20 in",[{group:"Frame",label:"Gold"}])`; `lineKey("p", undefined, undefined) === lineKey("p", undefined, [])`; `describeAddons([{group:"Frame",label:"Black"}]) === "Black frame"`; `describeAddons([{group:"Frame",label:"No frame"}]) === "No frame"`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** and use it in `addItem`; show `describeAddons` under the size in cart, drawer and checkout summary; send `addons` in the checkout request body. **Step 4: Run tests + typecheck** — PASS.

---

### Task 5: Product page uses real variants, frames and specs

**Files:**
- Modify: `apps/storefront/components/product/product-experience.tsx`
- Create: `apps/storefront/components/product/product-options.tsx` (size picker + frame picker, client)
- Create: `apps/storefront/components/product/product-specs.tsx` (details list)
- Modify: `apps/storefront/components/product/product-detail.module.css` (styles for the two new parts)

**Interfaces:**
- Consumes: `ProductDto.variants/optionLabel/specs/addons/productType` (Task 2), `optionsForSize`, `resolveFrameChoice`, `getProductType` (Task 1), `addItem` with `addons` (Task 4).
- Produces: `<ProductOptions product variant onVariant frame onFrame />` and `<ProductSpecs product />`.

- [ ] **Step 1: Remove** `isSilkSheet`, `isKhaise`, `isBedInBag`, hard-coded `sizeOptions`, the `18000` override and the `bedInBagBundle` block.
- [ ] **Step 2: Implement** size picker from active variants (hidden when there is one variant), labelled `optionLabel`; frame picker from `optionsForSize`, each showing `+Rs n` (or "Included" at 0); on size change call `resolveFrameChoice`. Displayed price = variant price + frame price; strike-through from the variant's compare-at. SKU line shows the selected variant's sku. Add-to-bag passes `size: variant.title` (omitted when the only variant is "Default") and `addons`.
- [ ] **Step 3: `ProductSpecs`** renders type's spec fields that have values as a `<dl>`, plus legacy `material`/`color` when the type has no Material value; renders nothing when empty.
- [ ] **Step 4: Verify in the browser**: `/products/khaise` shows SINGLE/DOUBLE from the DB with Rs 14,500 / Rs 18,000; a product with one variant shows no picker; console clean.

---

### Task 6: Dashboard product editor

**Files:**
- Modify: `apps/storefront/app/api/admin/products/_product-input.ts`, `_product-save.ts`
- Modify: `apps/dashboard/src/services/productMapping.js`, `apps/dashboard/src/views/catalog/products/ProductForm.js`
- Create: `apps/dashboard/src/views/catalog/products/FramePriceTable.js`, `apps/dashboard/src/views/catalog/products/productTypes.js` (JS copy of type keys, labels, spec fields — the dashboard cannot import the TS package)
- Test: `tests/unit/product-input.test.ts` (or extend the existing product input test if one exists)

**Interfaces:**
- Consumes: `PRODUCT_TYPES` shape (Task 1), DB columns (Task 2).
- Produces: API input adds `productType: z.enum([...]).nullish()`, `optionLabel: optionalText`, `specs: z.record(z.string(), z.string().max(400)).default({})` (empty strings dropped), `addons: z.array(AddonGroupSchema).max(2).default([])`, where a frame price must be ≥ 0 and keys must match a submitted variant title or "Default". `productFields` saves them; `loadProduct` returns them.

- [ ] **Step 1: Failing tests**: input with a frame price keyed by a size not in `variants` → parse error; empty spec values are dropped; negative frame price → error.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement API**, then the form: Product type select (default from category via the JS map), "Option name" field above size rows, spec fields for the type, and `FramePriceTable` (rows = frames with label + up/down + remove, columns = current size rows, empty cell = not offered) shown when the type has Frame. `toApiPayload`/`fromApiProduct` map the new fields. **Step 4: Run tests + typecheck** — PASS.

---

### Task 7: Promo banner section

**Files:**
- Modify: `packages/validation/src/cms.ts` (`SECTION_TYPES`, `sectionDataSchemas`)
- Create: `apps/storefront/components/cms/promo-banner.tsx`, `apps/storefront/components/cms/promo-banner.module.css`
- Modify: `apps/storefront/components/cms/cms-block-renderer.tsx` (case `promo_banner`)
- Modify: `apps/dashboard/src/views/settings/storefront/SectionForms.js` (registry entry + `PromoBannerForm`)
- Test: `tests/unit/promo-banner.test.ts`

**Interfaces:**
- Produces: schema `promo_banner: z.object({ ...hidden, eyebrow: optionalText(40), headline: text(80), body: optionalText(200), ctaLabel: text(30), ctaHref: linkHref, imageUrl: imageUrl, code: optionalText(30), endsAt: z.string().datetime({ offset: true }).optional(), tone: z.enum(["light","dark"]).default("light") })` (reuse the file's existing `linkHref`/image validators). `isPromoLive(data: { endsAt?: string; hidden?: boolean }, now?: Date): boolean` exported from `promo-banner.tsx`'s sibling `apps/storefront/lib/promo.ts`.

- [ ] **Step 1: Failing tests**: valid data parses; missing headline fails; `isPromoLive({ endsAt: "2026-12-01T00:00:00Z" }, new Date("2026-12-02"))` is false; no `endsAt` → true; `hidden: true` → false.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** schema, `isPromoLive`, renderer (image on one side, eyebrow / Playfair headline / body / code with copy button / "Ends 15 December" / pill button on the other; dark tone = ink background with white text; stacks on mobile), and the dashboard form (fields above, image picker reused from the hero form, date input). **Step 4: Run tests + typecheck** — PASS.

---

### Task 8: Orders show the frame

**Files:**
- Modify: `apps/storefront/app/api/admin/orders/[id]/route.ts` (select `orderItems.addons`, append to item name: `Title — 16x20 in · Black frame`)
- Modify: `apps/storefront/lib/account-data.ts` and `apps/storefront/components/account/account-dashboard.tsx` (show `describeAddons`)
- Modify: `apps/storefront/app/api/track/route.ts` if it lists items

- [ ] **Step 1: Implement** using `describeAddons` (Task 4). **Step 2: Typecheck** — PASS.

---

### Task 9: Verify end to end

- [ ] Run `npx tsc --noEmit -p apps/storefront`, `npx vitest run`, and `npx eslint` on changed storefront folders. Expected: only the pre-existing failures (`mapOrderRow`, `jsonwebtoken` suites).
- [ ] Browser: product page with variants and frames (after the owner sets frames on one product in the dashboard, or with the owner's OK to set them on one live product), add two frames of one print, cart shows two lines with correct totals, checkout summary matches.
- [ ] Ask the owner before placing any test order on live.
