// Product types decide which main option a product offers, which add-ons it can carry
// and which spec fields the dashboard asks for. Stored per product as `products.product_type`.

export type ProductTypeKey = "bedding" | "wall_art" | "wall_clock" | "mirror" | "furniture" | "lighting" | "decor";

export type SpecField = { key: string; label: string; hint?: string };

export type ProductTypeDef = {
  key: ProductTypeKey;
  label: string;
  defaultOptionLabel: string;
  addonGroups: string[];
  specs: SpecField[];
};

const dimensions: SpecField = { key: "dimensions", label: "Dimensions", hint: "For example 24 × 36 in" };

export const PRODUCT_TYPES: Record<ProductTypeKey, ProductTypeDef> = {
  bedding: {
    key: "bedding",
    label: "Bedding & linen",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "fabric", label: "Fabric", hint: "For example 100% cotton sateen" },
      { key: "threadCount", label: "Thread count / GSM", hint: "For example 300 TC" },
      { key: "pieceSizes", label: "Size per piece", hint: "For example Sheet 90 × 100 in, pillow cover 20 × 30 in" },
      { key: "includes", label: "Includes", hint: "For example 1 bed sheet, 2 pillow covers" },
      { key: "care", label: "Care", hint: "For example Machine wash cold" },
    ],
  },
  wall_art: {
    key: "wall_art",
    label: "Wall art",
    defaultOptionLabel: "Size",
    addonGroups: ["Frame"],
    specs: [
      { key: "material", label: "Material", hint: "For example Canvas, acrylic, MDF" },
      { key: "finish", label: "Print / finish", hint: "For example Matte giclée print" },
      { key: "thickness", label: "Thickness", hint: "For example 1.5 in stretcher bar" },
      { key: "orientation", label: "Orientation", hint: "Portrait, landscape or square" },
      { key: "hanging", label: "Hanging", hint: "For example Hook fitted on the back" },
      { key: "readyToHang", label: "Ready to hang", hint: "Yes or no" },
    ],
  },
  wall_clock: {
    key: "wall_clock",
    label: "Wall clock",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "material", label: "Material", hint: "For example Acrylic and MDF" },
      { key: "diameter", label: "Diameter", hint: "For example 24 in" },
      { key: "movement", label: "Movement", hint: "For example Silent sweep" },
      { key: "battery", label: "Battery", hint: "For example 1 × AA, not included" },
      { key: "hanging", label: "Hanging" },
    ],
  },
  mirror: {
    key: "mirror",
    label: "Mirror",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "frameMaterial", label: "Frame material" },
      { key: "glass", label: "Glass", hint: "For example 4 mm silver mirror" },
      dimensions,
      { key: "hanging", label: "Hanging" },
    ],
  },
  furniture: {
    key: "furniture",
    label: "Furniture",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "material", label: "Material" },
      { key: "finish", label: "Finish" },
      { key: "dimensions", label: "Dimensions (W × D × H)", hint: "For example 48 × 14 × 30 in" },
      { key: "assembly", label: "Assembly", hint: "For example Comes assembled" },
      { key: "weightCapacity", label: "Weight capacity" },
    ],
  },
  lighting: {
    key: "lighting",
    label: "Lighting",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "material", label: "Material" },
      { key: "bulb", label: "Bulb / LED", hint: "For example Warm white LED, included" },
      { key: "power", label: "Power", hint: "For example USB or 220 V plug" },
      dimensions,
      { key: "cordLength", label: "Cord length" },
    ],
  },
  decor: {
    key: "decor",
    label: "Décor & gifts",
    defaultOptionLabel: "Size",
    addonGroups: [],
    specs: [
      { key: "material", label: "Material" },
      dimensions,
      { key: "includes", label: "Includes" },
      { key: "care", label: "Care" },
    ],
  },
};

export const PRODUCT_TYPE_KEYS = Object.keys(PRODUCT_TYPES) as ProductTypeKey[];

export function isProductTypeKey(value: unknown): value is ProductTypeKey {
  return typeof value === "string" && value in PRODUCT_TYPES;
}

export function getProductType(key: string | null | undefined): ProductTypeDef {
  return isProductTypeKey(key) ? PRODUCT_TYPES[key] : PRODUCT_TYPES.decor;
}

// Ordered: the first rule whose pattern matches the category slug wins. Clocks and mirrors come
// before wall art because their slugs also say "wall-art"; linen words come before furniture
// because "table-covers" and "table-runners" are linen, not tables.
const CATEGORY_RULES: [RegExp, ProductTypeKey][] = [
  [/clock/, "wall_clock"],
  [/mirror/, "mirror"],
  [/bed|sheet|duvet|quilt|comforter|towel|cushion|pillow|linen|curtain|blind|throw|blanket|mattress|cover|runner|napkin|apron|robe|mat(s)?(-|$)|coaster/, "bedding"],
  [/wall-art|canvas|calligraphy|frame|acrylic|quote|landscape|couple|name-plate|sign/, "wall_art"],
  [/decor|showpiece|planter|basket/, "decor"],
  [/table|console|trolley|shel|ottoman|stool|furniture/, "furniture"],
  [/lamp|(^|-)led(-|$)|light/, "lighting"],
];

export function defaultTypeForCategory(categorySlug: string | null | undefined): ProductTypeKey {
  const slug = (categorySlug ?? "").toLowerCase();
  if (!slug) return "decor";
  for (const [pattern, key] of CATEGORY_RULES) if (pattern.test(slug)) return key;
  return "decor";
}

/**
 * Type for a product with no saved type: the first slug a rule recognises wins, so pass the
 * category first and then the collections from most to least specific. Décor & gifts otherwise.
 */
export function defaultTypeForSlugs(slugs: (string | null | undefined)[]): ProductTypeKey {
  for (const slug of slugs) {
    const s = (slug ?? "").toLowerCase();
    if (!s) continue;
    for (const [pattern, key] of CATEGORY_RULES) if (pattern.test(s)) return key;
  }
  return "decor";
}
