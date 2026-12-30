# Landing page: UI/UX audit and improvement plan

Date: 2026-12-30. Scope: landing page only (`/`), including the header, footer, popup and chat button shown on it.
Method: project code, plus the live site at 1280x960 and 375x812. No analytics were available, so priorities are expert judgement, not measured conversion data.
Status: phases 1 to 3 are built behind a switch in `apps/storefront/lib/landing-design.ts` (`"new"` or `"classic"`). Not committed.
Kept at the owner's request: both scroll effects (findings 9 and 10).
Still open: finding 2 (photo rights), the names or photos of the two sale products (5), a larger first hero photo (25) and the correct city (26).
Added after the second audit, behind the same switch: shop by room, wall art by budget, custom calligraphy, slim collection banners, working filters and sorting, own photos in the menu, and clearer product pages.
Waiting on the owner: product sizes, finishes and extra photos, online payment accounts, bundles, gift options, customer photos and whether the four showrooms are real.
Found while building: 50 or so wall art photos come from another shop, some with its name and prices on them. The new design keeps them out of the landing page rows; they still show on collection pages and in the menu.

## Verdict

The base is good: strong room photography, a calm palette, clean product cards, good reduced-motion support and a dashboard-editable page.
The page does not yet work as a shop window. It carries another company's logo, never shows a wall art product, and takes about seven desktop screens of scrolling to reach the first product.

## What to keep

- Large room photography and the restrained white, ink and warm-neutral palette
- Montserrat as the interface font
- Product card layout, hover image and sale/new badges
- Category tabs inside the Home Decor section
- WhatsApp chat, which suits Pakistani shoppers
- The existing section system, so most new sections can be managed from the dashboard

## Findings

### Critical: fix before sending traffic to the site

| # | Finding | Evidence | Fix |
|---|---|---|---|
| 1 | The logo reads "Bareezé home expressions", another brand | `apps/storefront/public/home/logo.svg`, used in the header and footer | Replace with a Dec Walls logo (dark, light and favicon) |
| 2 | Reference-store images are still in the project | `apps/storefront/public/bareeze/`; `bareezehome.com.pk` and `pyariwalls.pk` are allowed image hosts in `packages/validation/src/cms.ts` | Confirm rights to every image; replace those you do not own |
| 3 | Wall art is the main offer, but no wall art product appears on the page | `/collections/canvas-and-wall-art` lists 76 products; the page features tables, lamps and bedding | Make wall art the first product section |
| 4 | Test text is live: "DFSFSDF" and "CANDLE FORT", plus a tile named "Candle For" | Second announcement strip, hero slide 4, collection tile 6 | Correct or remove |
| 5 | Sale items do not match their photos | "Printed Bedding Set" and "Coverlet" both show a stool | Correct the name or the photo |
| 6 | Reviews are built-in sample text but are introduced as "Real stories" | `packages/domain/src/cms/defaults.ts`, from line 241 | Hide until real reviews exist |
| 7 | Tiles advertise 50% and 30% off; the only sale items are 10% and 12% off | Tile badges compared with `/collections/sale`, which has 2 products | Remove the badges or run the real offer |
| 8 | The footer shows Visa and Mastercard, but checkout has no card method. Cash on delivery is not shown | `store-footer.tsx` compared with `lib/payment-config.ts` | Show only the methods that are enabled, with cash on delivery first |

### High: hurts shopping

| # | Finding | Evidence | Fix |
|---|---|---|---|
| 9 | The hero holds the page for four full screens | `hero-carousel.tsx` pins the page and moves one slide per gesture | One hero, or a normal carousel that never captures scrolling |
| 10 | A second scroll capture follows straight after | `category-scroll-gallery.tsx` pans sideways while pinned on desktop | Static category grid |
| 11 | Every hero button goes to the same place | All four slides link to `/collections/new-in` | Link each slide to its own collection |
| 12 | The hero says what, not why | "Wall Art / Shop Now": no benefit, price, delivery or payment message | New headline, one supporting line, two buttons |
| 13 | Phones have no add-to-bag or wishlist on cards | `product-card.module.css` hides `.actions` below 992px | Always-visible heart and a small add button |
| 14 | Section photos do not match their sections | Bedding banner shows candles; Home Decor tile shows a prayer mat; Baby & Nursery shows sofa cushions | Re-shoot or re-assign images |
| 15 | The two sale products appear twice in a row | "On sale" grid, then the Sale tab directly below | Keep one; hide sale sections with fewer than 4 products |
| 16 | Trust messages come near the bottom | Delivery and guarantee badges follow the video | Move directly below the hero |
| 17 | "100% Satisfaction" and "Product Guarantee" are vague | The code already holds real facts: 3–5 working days, 14-day returns, free delivery over Rs 5,000 | Use the specific facts |

### Medium: polish and consistency

| # | Finding | Fix |
|---|---|---|
| 18 | Email is requested three times: popup, page section, footer | Keep the footer form and one other; delay the popup until the visitor has viewed a product |
| 19 | The popup uses Playfair Display; nothing else on the page does | Use one heading style everywhere |
| 20 | Long uppercase product names wrap to three lines on phones | Sentence case, two-line limit, sizes moved to a small second line |
| 21 | Headings switch between left and centre alignment, and section spacing varies | One section header: title left, "View all" right |
| 22 | Hero text is hard to read over bright areas (window, white bedding) | Stronger shade behind the text, smaller heading |
| 23 | Hero dots are 5–8px; the phone wishlist and cart icons measure 22px | 44px touch areas |
| 24 | The bottom-right corner is crowded: chat, scroll-to-top, and the footer's own "Back to top", which chat covers | Keep chat; remove the floating arrow on this page |
| 25 | `hero-3.jpg`, the first image seen, is 1376px wide and stretched on large screens | Supply at least 2400px |
| 26 | The live footer says Faisalabad; the company text in `lib/site-content.ts` says Lahore | Use one address |
| 27 | "Read More" on the wall art video opens the About page | "Shop wall art", linked to the wall art collection |

## Proposed landing page

```
 1  Offer bar      Free delivery over Rs 5,000 · Cash on delivery · 14-day returns
 2  Header         Dec Walls logo · menu · visible search (desktop) · account/heart/bag
 3  Hero           One room photo, about 80% of screen height
                   "Wall art that finishes the room"
                   [Shop wall art]  [Shop by room]
 4  Trust strip    Delivery 3–5 days | Cash on delivery | 14-day returns | WhatsApp help
 5  Shop by category   6 tiles, no scroll capture
 6  Wall art picks     8 products; tabs only for collections that exist      ← first products
 7  Shop by room       Living · Bedroom · Dining · Office · Nursery          NEW
 8  Shop the look      One room photo with tappable product points           NEW
 9  Home decor         Existing tabbed section, shorter banner
10  Size guide         "What size fits my wall?" sofa and bed diagrams       NEW
11  Bedding            Compact row
12  Reviews            Real, verified, with customer photos                  WHEN AVAILABLE
13  Brand story        Existing video, linked to wall art
14  Newsletter         One signup
15  Footer             Correct logo, address and payment methods
```

Target: first product within about two screens on desktop and three on phones (today: about seven on desktop).

## What to add

| Addition | Why it matters here | Needs |
|---|---|---|
| Shop by room | People decorate a room, not a product category | Room tags or collections, 5 photos |
| Wall size guide | Wrong size is the main worry when buying wall art online | Diagrams; sizes already exist on products |
| Shop the look | Shows scale and raises items per order | New section type, 1–3 styled photos |
| Shop by style (Islamic calligraphy, abstract, botanical, modern) | The wall art range is large enough to need narrowing | Style tags on products |
| Best sellers | Helps undecided visitors | Real order data; hide until there is enough |
| Customer photos and verified reviews | Strongest trust signal for a newer store | Real customers and permission |
| Recently viewed | Helps returning visitors | Saved in the browser only |
| Low-stock or real delivery date on cards | Honest urgency | Live stock only, never invented |

Skip: fake countdowns, spin-to-win, "X people viewing", more animation, and an AR preview for now.

## Visual direction

- **Colour:** keep white, ink and warm neutral. Use one accent. The code currently mixes `#f05e2d`, `#c2410c` and `#a85a24`; keep `#c2410c` for sale and active states because it reads better on white.
- **Type:** Montserrat throughout. Hero about 64–80px on desktop (now 192px at 1440px wide) and 40px on phones; section titles 32/26px; product names 14–15px in sentence case.
- **Spacing:** 96px between sections on desktop, 56px on phones, one content width of 1410px.
- **Buttons:** one solid ink primary and one outlined secondary. The hero's main button should be solid.
- **Images:** 4:5 for products and categories, warm daylight, art shown on a wall with furniture for scale.
- **Motion:** gentle fades and image hover only. No scroll capture.

## Phased plan

### Phase 1: trust and content
Findings 1–8, 11, 14, 26, 27. Mostly content, set through the dashboard where the field exists; the logo, payment badges and reviews wording need code or file changes.
Done when: no other brand, test text, unproven claim or mismatched photo remains.

### Phase 2: structure
Findings 3, 9, 10, 12, 15–17. Files: `hero-carousel.tsx`, `category-scroll-gallery.tsx`, `cms-block-renderer.tsx`, the hero styles in `globals.css`, and the section order.
Done when: the page scrolls normally, wall art is the first product row, and trust facts sit under the hero.

### Phase 3: phone shopping and polish
Findings 13, 18–25. Files: `product-card.tsx` and its styles, `newsletter-popup.tsx`, `store-header.tsx`, `scroll-to-top.tsx`.
Done when: a visitor can save and add a product from a phone card, all controls have 44px touch areas, and headings and spacing match.

### Phase 4: new sections
Shop by room, size guide, shop the look, then style filters. Each needs a new section type in `packages/validation/src/cms.ts`, a storefront component and a dashboard form.
Done when: each section is editable in the dashboard and hides itself when empty.

### Checks for every phase
Before/after screenshots at 375, 768, 1280 and 1440px; keyboard and reduced-motion pass; no sideways page scroll; Lighthouse before and after on mobile.
Track hero clicks, category clicks, product clicks, add-to-bag and scroll depth so later changes rest on evidence.

## Needed from the owner

1. Dec Walls logo as SVG, or approval to use a simple text logo
2. Confirmation of which photos you own or may use
3. Approval to lift the November design freeze for the landing page
4. Whether the 50% and 30% offers are real
5. Correct city and address
