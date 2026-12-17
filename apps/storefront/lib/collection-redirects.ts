/**
 * Old collection addresses and the collection that replaced each one (December 2026 cleanup).
 * Used only when the old collection no longer exists, so it is safe to ship before the cleanup runs.
 */
const REPLACED_BY: Record<string, string[]> = {
  "new-in": ["new-arrivals", "best-sellers", "baby-shop-services", "custom-made-sets", "wholesale-enquiries"],
  "canvas-and-wall-art": [
    "wooden-wall-art", "acrylic-wall-art", "acrylic-wall-art-decor", "canvas-wall-art", "modern-wall-art", "business-signs-logos",
    "custom-business-signs", "kids-decorative-wall-art", "tea-coaster", "quotes-wall-art", "couple-wall-art", "modern-house-name-plates",
    "wall-art-custom", "canvas-custom", "personalized-name-plates", "kids-name-signs", "custom-wall-art", "custom-design-orders",
    "abstract-canvas-art", "signature-canvas-art", "nature-landscape-art", "floral-canvas-art", "modern-canvas-art",
    "motivational-quote-art", "kids-canvas-art", "legends-personalities-art", "laser-cutwork-frame", "custom-photo-canvas",
    "hand-painted-canvas-art",
  ],
  "islamic-wall-art": ["premium-islamic-decor", "islamic-canvas-art"],
  "wall-clocks": ["acrylic-wall-clocks"],
  "mirror-wall-art": [],
  "home-decor": [
    "home-decor-luxury", "decorative-showpieces", "table-decor", "planters", "accessories", "led-lamps", "shelves", "decorative-frames",
    "home-decor-curtains", "home-decor-blinds", "curtains-and-blinds", "curtains-by-fabric", "curtains-by-design", "curtain-accessories",
    "blinds-track-systems", "curtains-special-collections", "curtains-shop-services", "luxury-velvet-curtains", "jacquard-curtains",
    "premium-curtains", "gradient-double-shaded-curtains", "gradient-double-shade-curtains", "laser-cutwork-curtains",
    "laser-cut-velvet-curtains", "velvet-curtains", "sheer-net-curtains", "silk-curtains", "jute-curtains", "digitally-printed-curtains",
    "kids-printed-curtains", "kids-curtains", "luxury-curtain-collection", "custom-made-curtains", "curtain-installation-service",
    "curtain-new-arrivals", "curtain-best-sellers", "custom-curtain-orders", "curtain-rods-pipes", "ceiling-tracks-railing",
    "end-caps-finials", "tassels-trimmings", "tie-belts-holdbacks", "premium-blinds", "roller-blinds", "roman-blinds", "zebra-blinds",
  ],
  "home-decor-furniture": ["tables-consoles", "ottoman-stools", "serving-trolleys"],
  bedding: [
    "bath", "dining", "living", "cushion-covers", "coverlets", "bedding-bed-linen", "bedding-essentials", "bedding-comfort-luxury",
    "bedding-kitchen-linen", "bedding-islamic-essentials", "bedding-bath-linen", "bedsheets", "velvet-bedsheets", "designer-bedsheets",
    "pillow-covers", "bed-runners", "bedspreads", "mattress-protectors", "mattress-toppers", "bedding-cushion-fillings",
    "blankets-throws", "luxury-bridal-bedding", "comforter-sets", "duvet-sets", "quilts", "custom-made-bedding", "table-runners",
    "table-mats", "table-covers", "cloth-napkins", "kitchen-aprons", "prayer-mats", "personalized-prayer-mats",
    "couple-prayer-mat-sets", "quran-covers", "personalized-quran-covers", "kids-prayer-mats", "bridal-islamic-gift-sets",
    "islamic-gift-sets", "bath-towels", "bathrobes", "bath-mats", "laundry-bags",
  ],
  "baby-and-nursery": [
    "baby-sleep-comfort", "baby-nursery-essentials", "baby-bassinets", "carry-nests", "baby-cot-sets", "snuggle-beds",
    "baby-comforter-sets", "kids-nursery-sets", "baby-support-seats", "storage-baskets", "cot-accessories", "nursery-bedding",
    "kids-learning-tools",
  ],
};

const TARGETS = new Map(Object.entries(REPLACED_BY).flatMap(([to, from]) => from.map((slug) => [slug, to] as const)));

/** The collection that took over a removed one, or undefined when the address was never a collection. */
export function replacementCollection(slug: string): string | undefined {
  return TARGETS.get(slug);
}
