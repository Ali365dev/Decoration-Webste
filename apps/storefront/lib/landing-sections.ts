import type { SectionData } from "@dec-walls/validation/cms";
import { FREE_DELIVERY_THRESHOLD, formatRs } from "./money";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS } from "./store-facts";

/** What the new design's own sections say until the owner changes them in the dashboard (Storefront, Home page). */

const CSV = "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-";

export const roomsSection = (): SectionData<"shop_by_room"> => ({
  heading: "Shop by room",
  text: "Wall art, tables and bedding, picked for the room you are working on.",
  rooms: [
    { label: "Living room", href: "/collections/home-decor-furniture", image: "/home/rooms/living-room-table.webp" },
    { label: "Bedroom", href: "/collections/bedding", image: "/home/cat-1.jpg" },
    { label: "Prayer area", href: "/collections/islamic-wall-art", image: "/home/rooms/prayer-area.webp" },
    { label: "Hallway", href: "/collections/canvas-and-wall-art", image: "/home/banner-a1.jpg" },
  ],
  ctaLabel: "View all products",
  ctaHref: "/search",
});

/** The owner makes the wall art and tables. Add places, years or methods only once the owner confirms them. */
export const madeByUsSection = (): SectionData<"made_by_us"> => ({
  heading: "Made by us, not just sold by us",
  text: [
    "Our wall art and tables are made by us, here in Pakistan. You order from the people who make the piece, so questions about size or finish come straight to us.",
    `If a piece is not right for your room, you have ${RETURN_WINDOW_DAYS} days to return it.`,
  ].join("\n\n"),
  image: `${CSV}29.jpg`,
  imageAlt: "Two framed calligraphy prints, Bismillah and Alhamdulillah, above a wooden console",
  ctaLabel: "Shop wall art",
  ctaHref: "/collections/canvas-and-wall-art",
});

/** Each piece has a 3:4 picture of the artwork alone, which fills the frame. */
export const framedSection = (): SectionData<"framed_wall_art"> => ({
  heading: "Wall art, up close",
  pieces: [
    { productSlug: "gold-acrylic-ayatul-kursi-wall-art-luxury-islamic-decor-22", image: "/home/wall-art/verse-panel.webp" },
    { productSlug: "makka-kiswah-kaaba-door-madina-jali-acrylic-wall-decor-27", image: "/home/wall-art/kaaba-arch.webp" },
    { productSlug: "zulfiqar-e-ali-golden-black-premium-wall-art-24", image: "/home/wall-art/zulfiqar-carving.webp" },
    { productSlug: "durood-shareef-acrylic-wall-art-2026-21", image: "/home/wall-art/durood-panel.webp" },
  ],
  collectionSlug: "canvas-and-wall-art",
  ctaLabel: "View all wall art",
});

/** Personal names and verses are agreed in a chat, so nothing here promises a price or a date. */
export const calligraphySection = (): SectionData<"custom_piece"> => ({
  heading: "Your name or verse, made for your wall",
  text: "Send us the words, the size and the finish you like. We agree the design, price and delivery date with you before you order.",
  image: `${CSV}21.jpg`,
  imageAlt: "Round black and gold calligraphy above a console table",
  ctaLabel: "Start on WhatsApp",
  message: "Hello Dec Walls, I would like a custom name or calligraphy piece. The words are:",
});

export const careSection = (): SectionData<"customer_care"> => ({
  heading: "Customer care",
  tasks: [
    { icon: "package-search", title: "Track your order", text: "Enter your order number to see where your parcel is.", href: "/pages/track-order", action: "Track order" },
    { icon: "truck", title: "Delivery", text: `${DELIVERY_TIME} across Pakistan. Free on orders over ${formatRs(FREE_DELIVERY_THRESHOLD).replace(" ", "\u00a0")}.`, href: "/pages/faqs", action: "Read more" },
    { icon: "undo", title: "Return products", text: `Return or exchange unused items within ${RETURN_WINDOW_DAYS} days of delivery.`, href: "/pages/returns", action: "Read more" },
    { icon: "banknote", title: "Cash on delivery", text: "Pay the courier when it arrives, in most of the country.", href: "/pages/faqs", action: "Read more" },
  ],
});

/** What a shopper wants to know before browsing, from the same facts the product and checkout pages use. */
export const trustFacts = (): SectionData<"trust_badges">["items"] => [
  { icon: "truck", label: "Free delivery", detail: `On orders over ${formatRs(FREE_DELIVERY_THRESHOLD)}` },
  { icon: "banknote", label: "Cash on delivery", detail: `Arrives in ${DELIVERY_TIME}` },
  { icon: "rotate-ccw", label: `${RETURN_WINDOW_DAYS}-day returns`, detail: "Easy returns and exchanges" },
  { icon: "message-circle", label: "Help on WhatsApp", detail: "Ask about sizes or orders" },
];
