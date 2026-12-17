# Product, cart and checkout redesign: plan

**Goal:** Build the approved redesign. **Spec:** `docs/superpowers/specs/2026-12-16-product-cart-checkout-redesign-design.md` (its Constraints apply to every task). **Execution:** in the current session, no commits.

**Architecture:** Pure logic goes in `apps/storefront/lib` with unit tests; `CartProvider` holds bag, later list, saved products and discount code in localStorage; pages stay client components over the existing APIs.

## Review focus
- Sample account numbers written with different spacing are still hidden.
- Buy now pressed twice does not double the quantity.
- Undo restores the line in its old place, without duplicating one added again meanwhile.
- A card for a product with sizes opens the product instead of guessing a size.
- Damaged localStorage does not break the page.

## Tasks
- [x] **1. Shared logic.** Create `lib/payment-config.ts` (`publicPaymentConfig(data)`, `isMethodAvailable(config, method)`), `lib/bag.ts` (`addLine`, `restoreLine`, `toggleSlug`, `parseSlugs`), `lib/store-facts.ts` (copy constants, `whatsappLink`). Tests: `payment-config.test.ts`, `bag.test.ts`.
- [x] **2. State and APIs.** Extend `cart-context.tsx`; add `GET /api/products?slugs=`; filter `/api/payments/config`; refuse unavailable methods in `/api/checkout`.
- [x] **3. Shared UI.** Product card heart and bag, wishlist page, drawer and header prices.
- [x] **4. Product page.** New layout, panel, Buy now, WhatsApp, facts, phone buy bar.
- [x] **5. Cart page.** Save for later, undo, discount code, phone bar.
- [x] **6. Checkout.** `lib/checkout-prefill.ts`, tucked optional fields, available methods only.
- [x] **7. Verify.** Vitest, typecheck, lint, then browser at 1440 and 375 wide. Do not place a live order.
