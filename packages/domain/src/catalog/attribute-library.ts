// The owner's attribute values, defined once per product type and picked on each product:
// size names, frame names and the values of each spec field. Stored in `settings` under
// ATTRIBUTE_LIBRARY_KEY. Values typed on a product that are not listed yet are added on save.
import { z } from "zod";
import { PRODUCT_TYPES, PRODUCT_TYPE_KEYS, type ProductTypeKey } from "./product-types";

export const ATTRIBUTE_LIBRARY_KEY = "catalog.attributes";

export type TypeAttributes = { sizes: string[]; frames: string[]; specs: Record<string, string[]> };
export type AttributeLibrary = Record<ProductTypeKey, TypeAttributes>;

const MAX_VALUES = 100;
const MAX_LENGTH = 60;

const STARTER: Record<ProductTypeKey, { sizes: string[]; frames?: string[]; specs: Record<string, string[]> }> = {
  bedding: {
    sizes: ["Single", "Double", "Queen", "King"],
    specs: {
      fabric: ["100% cotton", "Cotton sateen", "Polycotton", "Velvet", "Silk"],
      threadCount: ["200 TC", "300 TC", "400 TC"],
      care: ["Machine wash cold", "Dry clean only"],
    },
  },
  wall_art: {
    sizes: ["12x16 in", "16x20 in", "18x24 in", "24x36 in"],
    frames: ["No frame", "Black", "White", "Gold", "Natural wood"],
    specs: {
      material: ["Canvas", "Acrylic", "MDF", "Metal", "Wood"],
      finish: ["Matte print", "Gloss print", "Hand-painted"],
      orientation: ["Portrait", "Landscape", "Square"],
      hanging: ["Hook fitted on the back", "Keyhole slots", "Double-sided tape"],
      readyToHang: ["Yes", "No"],
    },
  },
  wall_clock: {
    sizes: ["12 in", "18 in", "24 in"],
    specs: {
      material: ["Acrylic", "MDF", "Metal", "Wood"],
      movement: ["Silent sweep", "Ticking"],
      battery: ["1 × AA, not included", "1 × AA, included"],
    },
  },
  mirror: { sizes: ["Small", "Medium", "Large"], specs: { frameMaterial: ["Wood", "Metal", "Frameless"], glass: ["4 mm silver mirror", "5 mm silver mirror"] } },
  furniture: { sizes: [], specs: { material: ["Solid wood", "MDF", "Metal"], assembly: ["Comes assembled", "Easy self-assembly"] } },
  lighting: { sizes: [], specs: { bulb: ["Warm white LED, included", "Bulb not included"], power: ["220 V plug", "USB", "Battery"] } },
  decor: { sizes: [], specs: { material: ["Resin", "Ceramic", "Metal", "Wood", "Glass"] } },
};

/** Trimmed, blanks dropped, duplicates (any case) removed keeping the first spelling. */
export function normalizeValues(values: readonly unknown[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    if (typeof raw !== "string") continue;
    const value = raw.trim();
    if (!value || seen.has(value.toLowerCase())) continue;
    seen.add(value.toLowerCase());
    out.push(value);
  }
  return out;
}

function starterFor(key: ProductTypeKey): TypeAttributes {
  const starter = STARTER[key];
  const specs: Record<string, string[]> = {};
  for (const field of PRODUCT_TYPES[key].specs) specs[field.key] = [...(starter.specs[field.key] ?? [])];
  return { sizes: [...starter.sizes], frames: PRODUCT_TYPES[key].addonGroups.includes("Frame") ? [...(starter.frames ?? [])] : [], specs };
}

export const DEFAULT_ATTRIBUTE_LIBRARY: AttributeLibrary = Object.fromEntries(
  PRODUCT_TYPE_KEYS.map((key) => [key, starterFor(key)]),
) as AttributeLibrary;

const list = z.array(z.string().trim().max(MAX_LENGTH, `Values can be at most ${MAX_LENGTH} characters`)).max(MAX_VALUES, `A list can hold at most ${MAX_VALUES} values`);
const typeSchema = z.object({ sizes: list.default([]), frames: list.default([]), specs: z.record(z.string(), list).default({}) });
/** What PUT /api/admin/attributes accepts: any subset of types. */
export const attributeLibrarySchema = z.object(
  Object.fromEntries(PRODUCT_TYPE_KEYS.map((key) => [key, typeSchema.optional()])) as Record<ProductTypeKey, z.ZodOptional<typeof typeSchema>>,
);

/** A stored or submitted library, cleaned and completed: missing types and fields fall back to the starter lists. */
export function parseAttributeLibrary(value: unknown): AttributeLibrary {
  const parsed = attributeLibrarySchema.safeParse(value ?? {});
  const data = parsed.success ? parsed.data : {};
  const out = {} as AttributeLibrary;
  for (const key of PRODUCT_TYPE_KEYS) {
    const stored = data[key];
    const starter = DEFAULT_ATTRIBUTE_LIBRARY[key];
    if (!stored) {
      out[key] = structuredClone(starter);
      continue;
    }
    const specs: Record<string, string[]> = {};
    for (const field of PRODUCT_TYPES[key].specs) {
      specs[field.key] = field.key in stored.specs ? normalizeValues(stored.specs[field.key]!) : [...starter.specs[field.key]!];
    }
    out[key] = {
      sizes: normalizeValues(stored.sizes),
      frames: PRODUCT_TYPES[key].addonGroups.includes("Frame") ? normalizeValues(stored.frames) : [],
      specs,
    };
  }
  return out;
}

/** Adds the values used on one product to its type's lists. `changed` is false when all were listed already. */
export function mergeIntoLibrary(
  library: AttributeLibrary,
  typeKey: ProductTypeKey,
  used: { sizes: string[]; frames: string[]; specs: Record<string, string> },
): { library: AttributeLibrary; changed: boolean } {
  const type = PRODUCT_TYPES[typeKey];
  const current = library[typeKey];
  const add = (existing: string[], values: string[]) => normalizeValues([...existing, ...values]).slice(0, MAX_VALUES);

  const sizes = add(current.sizes, used.sizes.filter((s) => s.trim().toLowerCase() !== "default"));
  const frames = type.addonGroups.includes("Frame") ? add(current.frames, used.frames) : current.frames;
  const specs: Record<string, string[]> = { ...current.specs };
  for (const field of type.specs) {
    const value = used.specs[field.key];
    if (typeof value === "string" && value.trim()) specs[field.key] = add(current.specs[field.key] ?? [], [value]);
  }

  const next: TypeAttributes = { sizes, frames, specs };
  const changed = JSON.stringify(next) !== JSON.stringify(current);
  return { library: changed ? { ...library, [typeKey]: next } : library, changed };
}
