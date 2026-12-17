/**
 * Cuts the store down to 10 collections and 50 categories, and updates the menu and home page to match.
 *
 *   node scripts/catalog-cleanup.mjs                     check only: prints what would happen
 *   node scripts/catalog-cleanup.mjs --apply             saves a backup file, then makes the changes in one go
 *   node scripts/catalog-cleanup.mjs --restore <file>    puts back what the cleanup removed or changed
 *
 * Ship the link forwarding (apps/storefront/lib/collection-redirects.ts) before --apply.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** slug: [name, slugs whose products move in] */
export const COLLECTIONS = {
  "new-in": ["New In", []],
  sale: ["Sale", []],
  "canvas-and-wall-art": ["Wall Art", ["wooden-wall-art", "acrylic-wall-art", "canvas-wall-art", "acrylic-wall-art-decor", "couple-wall-art", "quotes-wall-art", "kids-canvas-art", "laser-cutwork-frame", "nature-landscape-art", "modern-house-name-plates"]],
  "islamic-wall-art": ["Islamic Wall Art", ["premium-islamic-decor", "islamic-canvas-art"]],
  "wall-clocks": ["Wall Clocks", ["acrylic-wall-clocks"]],
  "mirror-wall-art": ["Mirrors", []],
  "home-decor": ["Home Decor", ["home-decor-luxury", "led-lamps", "decorative-showpieces"]],
  "home-decor-furniture": ["Furniture", ["tables-consoles", "serving-trolleys", "ottoman-stools"]],
  bedding: ["Bedding & Linen", ["bath", "dining", "living"]],
  "baby-and-nursery": ["Baby & Nursery", ["baby-nursery-essentials", "kids-learning-tools", "nursery-bedding"]],
};

export const CATEGORIES = {
  "islamic-wall-art": ["Islamic Wall Art", ["premium-islamic-decor"]],
  "islamic-canvas-art": ["Islamic Canvas Art", []],
  "acrylic-wall-art-decor": ["Acrylic Wall Art", []],
  "modern-wall-art": ["Modern Wall Art", []],
  "abstract-canvas-art": ["Abstract Canvas Art", []],
  "floral-canvas-art": ["Floral Canvas Art", []],
  "nature-landscape-art": ["Nature & Landscape Art", []],
  "kids-canvas-art": ["Kids Canvas Art", []],
  "quotes-wall-art": ["Quotes Wall Art", []],
  "couple-wall-art": ["Couple Wall Art", []],
  "custom-wall-art": ["Custom Wall Art", []],
  "laser-cutwork-frame": ["Laser Cutwork Frames", ["laser-cutwork-curtains"]],
  "decorative-frames": ["Decorative Frames", []],
  "modern-house-name-plates": ["House Name Plates", []],
  "wall-clocks": ["Wall Clocks", ["acrylic-wall-clocks"]],
  "mirror-wall-art": ["Mirrors", []],
  "led-lamps": ["Lamps", []],
  "decorative-showpieces": ["Decorative Showpieces", []],
  planters: ["Planters", []],
  shelves: ["Shelves & Storage", []],
  "storage-baskets": ["Storage Baskets", []],
  "tables-consoles": ["Tables & Consoles", []],
  "serving-trolleys": ["Serving Trolleys", []],
  "ottoman-stools": ["Ottoman Stools", []],
  bedsheets: ["Bedsheets", []],
  bedspreads: ["Bedspreads", []],
  "comforter-sets": ["Comforter Sets", []],
  "duvet-sets": ["Duvet Sets", []],
  quilts: ["Quilts", []],
  "blankets-throws": ["Blankets & Throws", []],
  "pillow-covers": ["Pillow Covers", []],
  "cushion-covers": ["Cushion Covers", []],
  "bath-towels": ["Bath Towels", ["bath-mats"]],
  bathrobes: ["Bathrobes", []],
  "table-covers": ["Table Covers", []],
  "table-runners": ["Table Runners", []],
  "table-mats": ["Table Mats", []],
  "prayer-mats": ["Prayer Mats", []],
  "quran-covers": ["Quran Covers", []],
  "islamic-gift-sets": ["Islamic Gift Sets", []],
  "velvet-curtains": ["Velvet Curtains", []],
  "jacquard-curtains": ["Jacquard Curtains", []],
  "sheer-net-curtains": ["Sheer & Net Curtains", []],
  "curtain-rods-pipes": ["Curtain Rods & Pipes", []],
  "roller-blinds": ["Roller Blinds", []],
  "roman-blinds": ["Roman Blinds", []],
  "zebra-blinds": ["Zebra Blinds", []],
  "baby-cot-sets": ["Baby Cot Sets", []],
  "nursery-bedding": ["Nursery Bedding", []],
  "kids-learning-tools": ["Kids Learning Tools", []],
};

/** Products that have no category today. product slug: category slug */
export const NEW_CATEGORY = {
  "silk-plain-bed-sheet-set": "bedsheets",
  "sale-bedding-set": "bedsheets",
  khaise: "bedspreads",
  "sale-coverlet": "bedspreads",
  "capp-169-qf-rp": "comforter-sets",
  "neck-roll": "cushion-covers",
  "tw-445b": "bath-towels",
  "table-linen": "table-covers",
  "quran-cover": "quran-covers",
};

const link = (label, slug, children = []) => ({ label, href: slug === "/" ? "/" : `/collections/${slug}`, children });

export const MENU = [
  link("HOME", "/"),
  link("NEW IN", "new-in"),
  link("WALL ART", "canvas-and-wall-art", [
    link("SHOP WALL ART", "canvas-and-wall-art", [
      link("All Wall Art", "canvas-and-wall-art"),
      link("Islamic Wall Art", "islamic-wall-art"),
      link("Wall Clocks", "wall-clocks"),
      link("Mirrors", "mirror-wall-art"),
    ]),
  ]),
  link("HOME DECOR", "home-decor", [
    link("SHOP HOME DECOR", "home-decor", [link("All Home Decor", "home-decor"), link("Furniture", "home-decor-furniture")]),
  ]),
  link("BEDDING & LINEN", "bedding"),
  link("BABY & NURSERY", "baby-and-nursery"),
  link("SALE", "sale"),
];

const nav = (label, slug) => ({ label, href: `/collections/${slug}` });
const slugIn = (href) => /^\/collections\/([a-z0-9-]+)$/.exec(href ?? "")?.[1];
const kept = (href) => !slugIn(href) || Boolean(COLLECTIONS[slugIn(href)]);

/** The section's new content, or null to take the section off the home page. */
export function cleanSection({ type, data }) {
  if (type === "banner" && Array.isArray(data.tiles)) {
    const tiles = data.tiles
      .map((t) => (slugIn(t.href) === "candle" ? { ...t, href: "/collections/home-decor" } : t))
      .filter((t) => kept(t.href));
    return { ...data, tiles };
  }
  if (type === "collection_tabs") return { ...data, tabs: data.tabs.filter((t) => COLLECTIONS[t.collectionSlug]) };
  if (type === "category_showcase") {
    if (data.heading === "sas" || !kept(data.ctaHref)) return null;
    if (slugIn(data.ctaHref) === "home-decor") {
      const categoryNav = [nav("All Home Decor", "home-decor"), nav("Furniture", "home-decor-furniture"), nav("Wall Clocks", "wall-clocks"), nav("Mirrors", "mirror-wall-art")];
      return { ...data, categoryNav, collectionSlug: "home-decor" };
    }
    if (slugIn(data.ctaHref) === "bedding") return { ...data, categoryNav: [nav("All Bedding & Linen", "bedding")], collectionSlug: "bedding" };
  }
  return data;
}

const TABLES = ["collections", "categories", "collection_products", "category_products", "navigation_items", "page_sections"];

/** Every slug and product the plan needs must exist, and no product may lose its last collection or category. */
export async function check(q) {
  const problems = [];
  const report = {};
  for (const [table, links, key, keep] of [
    ["collections", "collection_products", "collection_id", COLLECTIONS],
    ["categories", "category_products", "category_id", CATEGORIES],
  ]) {
    const rows = await q(
      `select c.slug, coalesce(json_agg(x.product_id) filter (where x.product_id is not null), '[]') as products
       from ${table} c left join ${links} x on x.${key} = c.id group by c.id`,
    );
    const bySlug = new Map(rows.map((r) => [r.slug, r.products]));
    for (const slug of Object.keys(keep)) if (!bySlug.has(slug)) problems.push(`${table}: "${slug}" does not exist`);
    const after = new Map(Object.entries(keep).map(([slug, [, from]]) => [slug, new Set([slug, ...from].flatMap((s) => bySlug.get(s) ?? []))]));
    const placed = new Set([...after.values()].flatMap((s) => [...s]));
    const removed = rows.filter((r) => !keep[r.slug]);
    for (const r of removed) for (const p of r.products) if (!placed.has(p)) problems.push(`${table}: product ${p} is only in "${r.slug}"`);
    report[table] = { now: rows.length, after: after.size, removed: removed.map((r) => r.slug).sort(), counts: Object.fromEntries([...after].map(([s, v]) => [s, v.size])) };
  }
  const found = await q(`select slug from products where slug = any($1::text[])`, [Object.keys(NEW_CATEGORY)]);
  for (const slug of Object.keys(NEW_CATEGORY)) if (!found.some((f) => f.slug === slug)) problems.push(`product "${slug}" does not exist`);
  return { problems, report };
}

export async function backup(q) {
  const out = {};
  for (const t of TABLES) out[t] = (await q(`select coalesce(json_agg(t), '[]') as rows from ${t} t`))[0].rows;
  return out;
}

/** Run inside a transaction. */
export async function apply(q) {
  for (const [table, links, key, keep] of [
    ["collections", "collection_products", "collection_id", COLLECTIONS],
    ["categories", "category_products", "category_id", CATEGORIES],
  ]) {
    for (const [slug, [name, from]] of Object.entries(keep)) {
      await q(`update ${table} set name = $2 where slug = $1`, [slug, name]);
      if (!from.length) continue;
      await q(
        `insert into ${links} (${key}, product_id, sort_order)
         select t.id, x.product_id, 1000 + row_number() over (order by min(x.sort_order), x.product_id)
         from ${table} t, ${links} x join ${table} s on s.id = x.${key}
         where t.slug = $1 and s.slug = any($2::text[])
         group by t.id, x.product_id
         on conflict do nothing`,
        [slug, from],
      );
    }
    const keepSlugs = Object.keys(keep);
    if (table === "categories") {
      await q(`update categories set parent_id = null where parent_id is not null`);
      for (const [product, category] of Object.entries(NEW_CATEGORY)) {
        await q(
          `insert into category_products (category_id, product_id) select c.id, p.id from categories c, products p
           where c.slug = $1 and p.slug = $2 on conflict do nothing`,
          [category, product],
        );
      }
    } else {
      // Descriptions repeat the old name ("Shop BEDDING at Dec Walls."); ones written by hand are left alone.
      await q(`update collections set description = 'Shop ' || name || ' at Dec Walls.' where slug = any($1::text[]) and description ~ '^Shop .* at Dec Walls\\.$'`, [keepSlugs]);
    }
    await q(`delete from ${table} where slug <> all($1::text[])`, [keepSlugs]);
  }

  const [{ id: menuId }] = await q(`select id from navigation_menus where key = 'main'`);
  await q(`delete from navigation_items where menu_id = $1`, [menuId]);
  const addItems = async (items, parentId) => {
    for (const [i, item] of items.entries()) {
      const [row] = await q(
        `insert into navigation_items (menu_id, parent_id, label, href, sort_order) values ($1, $2, $3, $4, $5) returning id`,
        [menuId, parentId, item.label, item.href, (i + 1) * 10],
      );
      await addItems(item.children, row.id);
    }
  };
  await addItems(MENU, null);

  for (const section of await q(`select id, type, data from page_sections`)) {
    const data = cleanSection(section);
    if (!data) await q(`delete from page_sections where id = $1`, [section.id]);
    else if (JSON.stringify(data) !== JSON.stringify(section.data)) {
      await q(`update page_sections set data = ($2::text)::jsonb where id = $1`, [section.id, JSON.stringify(data)]);
    }
  }
}

/** Run inside a transaction. Puts back rows the cleanup removed or changed; collections and categories added since are kept. */
export async function restore(q, saved) {
  const rows = (t) => [JSON.stringify(saved[t])];
  await q(`delete from navigation_items where menu_id in (select menu_id from json_populate_recordset(null::navigation_items, ($1::text)::json))`, rows("navigation_items"));
  for (const t of ["collections", "categories"]) {
    const isCategory = t === "categories";
    // Parents are set in a second step, so the order of the rows does not matter.
    const saved_ = isCategory ? [JSON.stringify(saved[t].map((c) => ({ ...c, parent_id: null })))] : rows(t);
    await q(`insert into ${t} select * from json_populate_recordset(null::${t}, ($1::text)::json) on conflict (id) do nothing`, saved_);
    const columns = isCategory ? "name = s.name, parent_id = s.parent_id" : "name = s.name, description = s.description";
    await q(`update ${t} t set ${columns} from json_populate_recordset(null::${t}, ($1::text)::json) s where s.id = t.id`, rows(t));
  }
  for (const [t, key] of [["collection_products", "collection_id"], ["category_products", "category_id"]]) {
    const recs = `json_populate_recordset(null::${t}, ($1::text)::json)`;
    const parent = t === "collection_products" ? "collections" : "categories";
    await q(`delete from ${t} where ${key} in (select id from json_populate_recordset(null::${parent}, ($1::text)::json))`, rows(parent));
    await q(`insert into ${t} select s.* from ${recs} s join products p on p.id = s.product_id on conflict do nothing`, rows(t));
  }
  await q(`insert into navigation_items select * from json_populate_recordset(null::navigation_items, ($1::text)::json) on conflict (id) do nothing`, rows("navigation_items"));
  await q(`insert into page_sections select * from json_populate_recordset(null::page_sections, ($1::text)::json) on conflict (id) do update set data = excluded.data, sort_order = excluded.sort_order`, rows("page_sections"));
}

async function main() {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const url = readFileSync(join(root, "apps/storefront/.env.local"), "utf8").match(/^DATABASE_URL=["']?([^"'\n]+)/m)?.[1];
  if (!url) throw new Error("DATABASE_URL is missing from apps/storefront/.env.local");
  const [mode, file] = process.argv.slice(2);
  if (mode && !["--apply", "--restore"].includes(mode)) throw new Error(`Unknown option ${mode}`);
  if (mode === "--restore" && !file) throw new Error("Give the backup file to restore");

  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {}, ...(mode ? {} : { connection: { default_transaction_read_only: "on" } }) });
  const query = (tx) => (text, params) => tx.unsafe(text, params);
  try {
    if (mode === "--restore") {
      const saved = JSON.parse(readFileSync(file, "utf8"));
      await sql.begin((tx) => restore(query(tx), saved));
      console.log("Restored", file);
      return;
    }
    const { problems, report } = await check(query(sql));
    for (const [t, r] of Object.entries(report)) console.log(`${t}: ${r.now} -> ${r.after}, removing ${r.removed.length}`, r.counts);
    if (problems.length) throw new Error(`Stopped, nothing changed:\n${problems.join("\n")}`);
    if (mode !== "--apply") return console.log("Check only. Nothing was changed.");

    // Running it again would delete categories and collections added since the cleanup.
    if (report.collections.now <= report.collections.after) throw new Error("Stopped, nothing changed: the cleanup has already been done");

    const dir = join(root, "backups");
    mkdirSync(dir, { recursive: true });
    const path = join(dir, `catalog-${new Date().toISOString().replace(/[:.]/g, "-")}.json`);
    await sql.begin(async (tx) => {
      const q = query(tx);
      writeFileSync(path, JSON.stringify(await backup(q)));
      console.log("Backup saved:", path);
      await apply(q);
    });
    console.log("Done. Save anything under Storefront in the dashboard to refresh the live pages.");
  } finally {
    await sql.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
