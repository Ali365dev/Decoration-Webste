# Product, cart and checkout redesign

**Approved by the user on 2026-12-16.** References: breakout.com.pk, saya.pk, desenio.com. Dashboard is out of scope.

## Why
The three buying pages look like different shops, several buttons do nothing, and some claims are untrue. Shoppers should trust the page and reach a placed order quickly.

## Approaches
1. **Restyle the current pages (chosen).** Keeps the working order system.
2. Copy one reference closely. They are fashion sites; sizes, frames and proportions do not fit wall art.
3. Rebuild from scratch. Slower, and risks the order flow for no shopper benefit.

## Design
- **Product:** large photos left, buying panel in view on the right: price and saving, size, frame, Add to bag, Buy now, WhatsApp, then four facts. Description, reviews, delivery and returns sit under the photos.
- **Cart:** item list, save for later, undo after removing, discount code. Total and Checkout stay visible on phones.
- **Checkout:** one page: contact, address, payment. Optional fields are tucked away. Cash on delivery first. Saved details are filled in for signed-in customers.
- **Everywhere:** Montserrat only, `Rs 1,234` prices, working heart and bag buttons, no Compare. "3–5 working days" delivery and 14-day returns (as in the returns policy).

## Constraints
- No commits unless the user asks. No writes to the live database. No schema changes. No new libraries.
- Transfer methods with sample or missing account numbers are hidden and refused by the server.
- The WhatsApp button uses 0300 0606662 (confirmed by the user); `NEXT_PUBLIC_WHATSAPP_NUMBER` overrides it.
- Products stay orderable and make no stock claim until real quantities exist.

## Not now
Writing reviews, Baadmay installments, sold-out labels and limits, a replacement logo, saving the wishlist to the customer account (it is kept in the browser).
