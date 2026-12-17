/**
 * Puts the 50 categories under 8 main categories. Adds the main ones; deletes nothing.
 *
 *   node scripts/catalog-subcategories.mjs            check only
 *   node scripts/catalog-subcategories.mjs --apply    make the change
 */
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

/** main category slug: [name, its subcategories] */
export const GROUPS = {
  "canvas-and-wall-art": ["Wall Art", ["islamic-wall-art", "islamic-canvas-art", "acrylic-wall-art-decor", "modern-wall-art", "abstract-canvas-art", "floral-canvas-art", "nature-landscape-art", "kids-canvas-art", "quotes-wall-art", "couple-wall-art", "custom-wall-art", "laser-cutwork-frame", "decorative-frames", "modern-house-name-plates"]],
  "home-decor": ["Home Decor", ["wall-clocks", "mirror-wall-art", "led-lamps", "decorative-showpieces", "planters", "storage-baskets"]],
  furniture: ["Furniture", ["tables-consoles", "serving-trolleys", "ottoman-stools", "shelves"]],
  bedding: ["Bedding", ["bedsheets", "bedspreads", "comforter-sets", "duvet-sets", "quilts", "blankets-throws", "pillow-covers", "cushion-covers"]],
  "bedding-bath-linen": ["Bath & Table Linen", ["bath-towels", "bathrobes", "table-covers", "table-runners", "table-mats"]],
  "bedding-islamic-essentials": ["Prayer & Islamic Gifts", ["prayer-mats", "quran-covers", "islamic-gift-sets"]],
  "curtains-and-blinds": ["Curtains & Blinds", ["velvet-curtains", "jacquard-curtains", "sheer-net-curtains", "curtain-rods-pipes", "roller-blinds", "roman-blinds", "zebra-blinds"]],
  "baby-and-nursery": ["Baby & Nursery", ["baby-cot-sets", "nursery-bedding", "kids-learning-tools"]],
};

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = readFileSync(join(root, "apps/storefront/.env.local"), "utf8").match(/^DATABASE_URL=["']?([^"'\n]+)/m)[1];
const apply = process.argv[2] === "--apply";
const sql = postgres(url, { prepare: false, max: 1, ...(apply ? {} : { connection: { default_transaction_read_only: "on" } }) });

try {
  const now = await sql`select slug from categories`;
  const have = new Set(now.map((r) => r.slug));
  const subs = Object.values(GROUPS).flatMap(([, s]) => s);
  const missing = subs.filter((s) => !have.has(s));
  const ungrouped = [...have].filter((s) => !subs.includes(s) && !GROUPS[s]);
  console.log({ now: have.size, main: Object.keys(GROUPS).length, sub: new Set(subs).size, missing, ungrouped, alreadyThere: Object.keys(GROUPS).filter((s) => have.has(s)) });
  if (missing.length || new Set(subs).size !== subs.length) throw new Error("Stopped, nothing changed: the list does not match the store");

  if (apply) {
    // Main categories that existed before the cleanup come back with their old ids, so its backup can still be restored.
    const file = readdirSync(join(root, "backups")).filter((f) => f.startsWith("catalog-")).sort()[0];
    const old = new Map(JSON.parse(readFileSync(join(root, "backups", file), "utf8")).categories.map((c) => [c.slug, c.id]));
    await sql.begin(async (tx) => {
      for (const [i, [slug, [name, children]]] of Object.entries(GROUPS).entries()) {
        const row = { slug, name, status: "published", sort_order: (i + 1) * 10, ...(old.has(slug) ? { id: old.get(slug) } : {}) };
        const [main] = await tx`insert into categories ${tx(row)} on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order returning id`;
        for (const [j, child] of children.entries()) {
          await tx`update categories set parent_id = ${main.id}, sort_order = ${(j + 1) * 10} where slug = ${child}`;
        }
      }
    });
    console.log("Done", await sql`select m.name, count(c.id)::int as subcategories from categories m join categories c on c.parent_id = m.id group by m.id order by m.sort_order`);
  }
} finally {
  await sql.end();
}
