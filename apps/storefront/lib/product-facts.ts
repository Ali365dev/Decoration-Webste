import { getProductType } from "@dec-walls/domain/catalog/product-types";
import type { ProductDto } from "@dec-walls/types";
import { formatDimensions, parseDimensions } from "./dimensions";

type Named = Pick<ProductDto, "name" | "material" | "color" | "specs">;

const MATERIALS: [RegExp, string][] = [
  [/\bacrylic\b/i, "Acrylic"],
  [/\bcanvas\b/i, "Canvas"],
  [/\bwood(en)?\b(?!\s*(look|grain))/i, "Wood"],
  [/\bsteel\b/i, "Steel"],
  [/\bmetal\b/i, "Metal"],
  [/\bsilk\b/i, "Silk"],
];
const COLOURS: [RegExp, string][] = [
  [/\bgold(en)?\b/i, "Gold"],
  [/\bblack\b/i, "Black"],
  [/\bsilver\b/i, "Silver"],
  [/\bwhite\b/i, "White"],
  [/\bcharcoal\b/i, "Charcoal"],
];

const found = (name: string, words: [RegExp, string][]) => words.filter(([re]) => re.test(name)).map(([, word]) => word);
const list = (words: string[]) => words.map((word, i) => (i ? word.toLowerCase() : word)).join(" and ");

/** Materials to filter by: what the dashboard says, or what the name plainly states. */
export function materialsOf(product: Named): string[] {
  const own = product.specs?.material?.trim() || product.material?.trim();
  return own ? [own] : found(product.name, MATERIALS);
}

export function coloursOf(product: Named): string[] {
  const own = product.color?.trim();
  return own ? [own] : found(product.name, COLOURS);
}

/** Pieces in the set, when the name gives a number. */
export function piecesOf(name: string): number | null {
  const match = name.match(/\bset of (\d+)\b|\b(\d+)[\s-]*(?:piece|pcs?)\b/i);
  return match ? Number(match[1] ?? match[2]) : null;
}

/** A size written in the name, like "24×48 in". */
export function sizeInName(name: string): string | null {
  if (!/\d\s*[x×*]\s*\d/i.test(name)) return null;
  const size = parseDimensions(name);
  return size ? formatDimensions(size, size.unit) : null;
}

/** Detail rows read from the name, for products with no details filled in. Nothing here is guessed. */
export function factsFromName(product: Named): { label: string; value: string }[] {
  const materials = materialsOf(product);
  const colours = coloursOf(product);
  const pieces = piecesOf(product.name);
  const size = sizeInName(product.name);
  return [
    ...(materials.length ? [{ label: "Material", value: list(materials) }] : []),
    ...(colours.length ? [{ label: "Colour", value: list(colours) }] : []),
    ...(pieces ? [{ label: "Pieces", value: String(pieces) }] : []),
    ...(size ? [{ label: "Size", value: size }] : []),
  ];
}

const FILLER = /selected for the .+ collection\.?$/i;

/** The saved description, or a short factual one when it is missing or only repeats the name. */
export function describeProduct(product: ProductDto): string {
  const own = product.description?.trim();
  if (own && !FILLER.test(own) && own.toLowerCase() !== product.name.toLowerCase()) return own;
  const type = getProductType(product.productType).label;
  const materials = list(materialsOf(product)).toLowerCase();
  const colours = list(coloursOf(product)).toLowerCase();
  const pieces = piecesOf(product.name);
  const lead = `${type}${materials ? ` in ${materials}` : ""}${colours ? `${materials ? "," : ""} in ${colours}` : ""}`;
  return `${lead}.${pieces && pieces > 1 ? ` Sold as a set of ${pieces}.` : ""}`;
}

/** Whether the page can state any measurement for this product. */
export function hasMeasurements(product: ProductDto): boolean {
  const specs = product.specs ?? {};
  if (["dimensions", "diameter", "pieceSizes"].some((key) => specs[key]?.trim())) return true;
  return Boolean(sizeInName(product.name)) || (product.variants ?? []).some((variant) => parseDimensions(variant.title));
}

/** Codes the import made from the web address ("neck-roll-default") mean nothing to a shopper. */
export function shownProductCode(sku: string | undefined, slug: string): string | undefined {
  return sku && !sku.toLowerCase().startsWith(slug.toLowerCase()) && sku.length <= 24 ? sku : undefined;
}
