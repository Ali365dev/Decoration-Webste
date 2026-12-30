import { defaultHomePage } from "@dec-walls/domain/cms/defaults";
import type { CmsBlockDto, ProductDto } from "@dec-walls/types";
import { hasSuitablePhoto } from "./product-photo";

/**
 * Corrections the new landing design makes to the saved home page while it renders. Nothing is written back.
 * Each one matches a specific saved value, so once that value is changed in the dashboard the dashboard wins.
 */

type Slide = { image: string; label?: string; heading: string; text?: string; ctaHref: string; ctaLabel?: string };
type Tile = { label: string; href: string; image: string; badge?: string; ctaLabel?: string };
type Review = { quote: string };

const CLOUD = "https://res.cloudinary.com/wleggyxw/image/upload";
const CANDLES_PHOTO = `${CLOUD}/v1795780504/dec-walls/storefront/dkbl2ef8hb3wpgrceei7.png`;
/** The Bedding section was saved with a second upload of the candles photo. */
const CANDLES_PHOTO_COPY = "dec-walls/storefront/qsdr6dls13dypomjd9ot";

/** The wall art row the new design adds. */
export const NEW_WALL_ART_ID = "new-wall-art";

/** Below this many products a sale or tab row looks empty, so it is left out. */
export const MIN_ROW_PRODUCTS = 4;

/** All four slides were saved with the New In link; each one now opens what it shows. */
const SLIDES: Record<string, Partial<Slide>> = {
  "wall art": {
    text: "Calligraphy, canvas and framed pieces, ready to hang.",
    ctaHref: "/collections/canvas-and-wall-art",
    ctaLabel: "Shop wall art",
  },
  bedding: {
    text: "Embroidered bed linen and soft layers for a restful room.",
    ctaHref: "/collections/bedding",
    ctaLabel: "Shop bedding",
  },
  "home decor": {
    text: "Tables, lamps and finishing touches for every corner.",
    ctaHref: "/collections/home-decor",
    ctaLabel: "Shop home decor",
  },
  "candle fort": {
    heading: "Warm Light",
    text: "Lamps and LED candles for slow evenings.",
    ctaHref: "/collections/home-decor",
    ctaLabel: "Shop lamps",
  },
};

const WALL_ART_TILE: Tile = {
  label: "Wall Art",
  href: "/collections/canvas-and-wall-art",
  image: "/home/rooms/wall-art-white-wall.webp",
  ctaLabel: "Shop wall art",
};

/** Saved tiles whose photo, name or link did not match, by saved name. */
const TILES: Record<string, Tile> = {
  "canvas & wall art": WALL_ART_TILE,
  "baby & nursery": {
    label: "Islamic Art",
    href: "/collections/islamic-wall-art",
    image: `${CLOUD}/v1/dec-walls/products/csv/csv-product-27.jpg`,
    ctaLabel: "Shop Islamic art",
  },
  "cushions & throws": {
    label: "Furniture",
    href: "/collections/home-decor-furniture",
    image: `${CLOUD}/v1/dec-walls/products/csv/csv-product-05.jpg`,
    ctaLabel: "Shop furniture",
  },
  "candle for": {
    label: "Lamps & Candles",
    href: "/collections/home-decor",
    image: CANDLES_PHOTO,
    ctaLabel: "Shop lamps",
  },
};

const TEST_MESSAGE = /^dfsfsdf$/i;

const sampleQuotes = new Set(
  defaultHomePage.blocks
    .filter((block) => block.type === "customer_reviews")
    .flatMap((block) => ((block.data.reviews as Review[] | undefined) ?? []).map((review) => review.quote)),
);

/** The heading the section was first saved with; a heading written in the dashboard is kept. */
const DEFAULT_REVIEWS_HEADING = "What Our Customers Say";

function fixSlide(slide: Slide): Slide {
  if (slide.ctaHref !== "/collections/new-in") return slide;
  return { ...slide, ...SLIDES[slide.heading.trim().toLowerCase()] };
}

function fixTiles(tiles: Tile[]): Tile[] {
  const fixed = tiles.map((tile) => TILES[tile.label.trim().toLowerCase()] ?? tile);
  // Wall art is what the store is known for, so it leads.
  return [...fixed.filter((tile) => tile === WALL_ART_TILE), ...fixed.filter((tile) => tile !== WALL_ART_TILE)];
}

function fixBlock(block: CmsBlockDto): CmsBlockDto | null {
  const { data } = block;
  switch (block.type) {
    case "hero":
      return { ...block, data: { ...data, slides: ((data.slides as Slide[] | undefined) ?? []).map(fixSlide) } };
    case "announcement":
      return ((data.messages as string[] | undefined) ?? []).some((message) => TEST_MESSAGE.test(message.trim())) ? null : block;
    case "banner":
      return { ...block, data: { ...data, tiles: fixTiles((data.tiles as Tile[] | undefined) ?? []) } };
    case "category_showcase":
      if (String(data.bannerImage).includes(CANDLES_PHOTO_COPY)) {
        return { ...block, data: { ...data, bannerImage: "/home/hero-bedding.jpg" } };
      }
      // The same cushion photo is already the third hero slide.
      if (data.heading === "Home Decor" && data.bannerImage === "/home/hero-decor.jpg") {
        return { ...block, data: { ...data, bannerImage: "/home/promo-living-room.webp" } };
      }
      return block;
    case "video_showcase": {
      const cta = data.cta as { href: string } | undefined;
      return cta?.href === "/pages/about"
        ? { ...block, data: { ...data, cta: { label: "Shop wall art", href: "/collections/canvas-and-wall-art" } } }
        : block;
    }
    case "customer_reviews": {
      // Sample quotes are not customers' words, so only real ones stay. With none, the section invites the first.
      const reviews = ((data.reviews as Review[] | undefined) ?? []).filter((review) => !sampleQuotes.has(review.quote));
      const heading = data.heading && data.heading !== DEFAULT_REVIEWS_HEADING ? data.heading : "Let customers speak for us";
      return { ...block, data: { ...data, heading, reviews } };
    }
    // The footer directly below already has a signup form.
    case "newsletter":
      return null;
    default:
      return block;
  }
}

/** The saved home page sections, corrected and in the new design's order. */
export function newLandingBlocks(blocks: CmsBlockDto[]): CmsBlockDto[] {
  const fixed = [...blocks].sort((a, b) => a.sortOrder - b.sortOrder).flatMap((block) => fixBlock(block) ?? []);
  const trust = fixed.filter((block) => block.type === "trust_badges");
  const rest = fixed.filter((block) => block.type !== "trust_badges");

  // Delivery and payment facts sit right under the hero (and the strip below it).
  const hero = rest.findIndex((block) => block.type === "hero");
  const afterHero = hero + (rest[hero + 1]?.type === "announcement" ? 2 : 1);
  rest.splice(afterHero, 0, ...trust);

  // Wall art is the first product row, straight after the categories.
  const categories = rest.findIndex((block) => block.type === "banner");
  rest.splice(categories >= 0 ? categories + 1 : afterHero + trust.length, 0, {
    id: NEW_WALL_ART_ID,
    type: "collection_tabs",
    sortOrder: 0,
    data: { heading: "Wall art for every room", tabs: [{ label: "Wall art", collectionSlug: "canvas-and-wall-art" }] },
  });
  return rest;
}

/** Products fit to feature on the landing page; the others return once they get a new photo. */
export function featuredProducts(products: ProductDto[]): ProductDto[] {
  return products.filter(hasSuitablePhoto);
}

/** Biggest real discount among these products, as a whole percentage. */
export function bestDiscount(products: ProductDto[]): number {
  return products.reduce((best, { price, compareAtPrice }) => {
    if (!compareAtPrice || compareAtPrice.amount <= price.amount) return best;
    return Math.max(best, Math.round((1 - price.amount / compareAtPrice.amount) * 100));
  }, 0);
}

/** The percentage a tile badge promises ("50%*" is 50), or null when it promises none. */
export function badgePercent(badge: string | undefined): number | null {
  const match = badge?.match(/(\d+)\s*%/);
  return match ? Number(match[1]) : null;
}
