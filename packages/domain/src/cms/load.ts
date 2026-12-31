import { and, asc, desc, eq, sql } from "drizzle-orm";
import { REVIEW_APPROVED, reviewerName } from "../catalog/reviews";
import type { CmsBlockDto, CmsBlockType, CmsPageDto, NavItemDto } from "@dec-walls/types";
import { getDb } from "@dec-walls/db/client";
import { contentBlocks, navigationItems, navigationMenus, pageSections, pages, reviews as reviewsTable, customers as customersTable } from "@dec-walls/db/schema";
import { contactSchema, LANDING_SECTION_TYPES, menuSchema, parseSection, type MenuKey } from "@dec-walls/validation/cms";
import { defaultContact, defaultHomePage, defaultMenus, type SiteContact } from "./defaults";
import { rowsToNavTree } from "./rows";

const COLLECTION_HREF_RE = /^\/collections\/([^/?#]+)/;

function collectMissingSlugs(items: NavItemDto[], acc = new Set<string>()): Set<string> {
  for (const item of items) {
    if (!item.imageUrl || !item.imageUrl2) {
      const m = item.href.match(COLLECTION_HREF_RE);
      if (m) acc.add(m[1]);
    }
    collectMissingSlugs(item.children, acc);
  }
  return acc;
}

type CollectionEntry = { url: string; href: string };
type CollectionSlots = [CollectionEntry | null, CollectionEntry | null];

function applyImageMap(items: NavItemDto[], map: Map<string, CollectionSlots>): NavItemDto[] {
  return items.map((item) => {
    const children = applyImageMap(item.children, map);
    const m = item.href.match(COLLECTION_HREF_RE);
    const slots = m ? map.get(m[1]) : undefined;
    if (!slots) return { ...item, children };
    const enriched: NavItemDto = { ...item, children };
    if (!item.imageUrl && slots[0]) { enriched.imageUrl = slots[0].url; enriched.imageHref = slots[0].href; }
    if (!item.imageUrl2 && slots[1]) { enriched.imageUrl2 = slots[1].url; enriched.imageHref2 = slots[1].href; }
    return enriched;
  });
}

/** For nav items without imageUrl/imageUrl2, auto-derive from the first 2 published products of their /collections/{slug} href. */
async function enrichNavItems(items: NavItemDto[]): Promise<NavItemDto[]> {
  const db = getDb();
  if (!db) return items;
  const slugs = [...collectMissingSlugs(items)];
  if (!slugs.length) return items;
  try {
    const rows = await db.execute<{ collection_slug: string; product_slug: string; image_url: string; rn: number }>(sql`
      WITH ranked AS (
        SELECT
          c.slug AS collection_slug,
          p.slug AS product_slug,
          pi.url AS image_url,
          ROW_NUMBER() OVER (
            PARTITION BY c.id
            ORDER BY cp.sort_order ASC NULLS LAST, p.created_at ASC
          ) AS rn
        FROM collections c
        JOIN collection_products cp ON cp.collection_id = c.id
        JOIN products p ON p.id = cp.product_id
        CROSS JOIN LATERAL (
          SELECT url FROM product_images
          WHERE product_id = p.id
          ORDER BY is_primary DESC, sort_order ASC
          LIMIT 1
        ) pi
        WHERE c.slug = ANY(ARRAY[${sql.join(slugs.map((s) => sql`${s}`), sql`, `)}])
          AND p.status = 'published'
      )
      SELECT collection_slug, product_slug, image_url, rn FROM ranked WHERE rn <= 2
    `);
    const map = new Map<string, CollectionSlots>();
    for (const row of rows) {
      const entry: CollectionEntry = {
        url: row.image_url,
        href: `/collections/${row.collection_slug}/products/${row.product_slug}`,
      };
      const existing = map.get(row.collection_slug) ?? [null, null];
      if (Number(row.rn) === 1) existing[0] = entry;
      else existing[1] = entry;
      map.set(row.collection_slug, existing);
    }
    return applyImageMap(items, map);
  } catch (err) {
    console.error("[cms] nav image enrichment failed", err);
    return items;
  }
}

export const HOME_SLUG = "home";
export const CONTACT_KEY = "site.contact";

type PageRow = { id: string; slug: string; title: string; seoTitle: string | null; seoDescription: string | null };
type SectionRow = { id: string; type: string; sortOrder: number; data: Record<string, unknown> };

/** Whether these stored sections, hidden ones included, were saved with the new design's sections. */
export const isArranged = (sections: { type: string }[]) => sections.some((s) => (LANDING_SECTION_TYPES as readonly string[]).includes(s.type));

/** The home page from its stored rows: hidden sections and sections with bad data are left out. */
export function buildHomePage(page: PageRow, sections: SectionRow[]): CmsPageDto {
  const blocks: CmsBlockDto[] = [];
  for (const section of [...sections].sort((a, b) => a.sortOrder - b.sortOrder)) {
    if (section.data?.hidden === true) continue;
    const parsed = parseSection(section.type, section.data);
    if (!parsed.ok) {
      console.error(`[cms] skipped home section ${section.id} (${section.type}): ${parsed.error}`);
      continue;
    }
    blocks.push({ id: section.id, type: section.type as CmsBlockType, sortOrder: section.sortOrder, data: parsed.data });
  }
  return {
    id: page.id,
    slug: page.slug,
    title: page.title,
    status: "published", // only published pages are read
    seoTitle: page.seoTitle,
    seoDescription: page.seoDescription,
    blocks,
    arranged: isArranged(sections),
  };
}

async function fallback<T>(what: string, fallbackValue: T, read: () => Promise<T | null>): Promise<T> {
  if (!getDb()) return fallbackValue;
  try {
    return (await read()) ?? fallbackValue;
  } catch (error) {
    console.error(`[cms] reading ${what} failed, showing default content`, error);
    return fallbackValue;
  }
}

/** Fetch up to `limit` approved reviews from the DB and shape them for the customer_reviews block. */
async function fetchApprovedReviewsForHome(limit = 6): Promise<{ name: string; location: string; rating: number; quote: string }[]> {
  const db = getDb();
  if (!db) return [];
  try {
    const rows = await db
      .select({
        rating: reviewsTable.rating,
        title: reviewsTable.title,
        body: reviewsTable.body,
        customerName: customersTable.fullName,
      })
      .from(reviewsTable)
      .leftJoin(customersTable, eq(reviewsTable.customerId, customersTable.id))
      .where(eq(reviewsTable.isApproved, REVIEW_APPROVED))
      .orderBy(desc(reviewsTable.createdAt))
      .limit(limit);
    return rows
      .filter((r) => r.body || r.title)
      .map((r) => ({
        name: reviewerName(r.customerName),
        location: "",
        rating: r.rating,
        quote: (r.body ?? r.title ?? "").trim(),
      }));
  } catch {
    return [];
  }
}

/** Inject real approved reviews into the customer_reviews block; fall back to defaults if none. */
async function injectReviews(page: CmsPageDto): Promise<CmsPageDto> {
  const liveReviews = await fetchApprovedReviewsForHome(6);
  if (!liveReviews.length) return page;
  return {
    ...page,
    blocks: page.blocks.map((block) =>
      block.type === "customer_reviews"
        ? { ...block, data: { ...block.data, reviews: liveReviews } }
        : block,
    ),
  };
}

export async function loadHomePage(): Promise<CmsPageDto> {
  const page = await fallback("home page", defaultHomePage, async () => {
    const db = getDb()!;
    const [row] = await db
      .select({ id: pages.id, slug: pages.slug, title: pages.title, seoTitle: pages.seoTitle, seoDescription: pages.seoDescription })
      .from(pages)
      .where(and(eq(pages.slug, HOME_SLUG), eq(pages.status, "published")));
    if (!row) return null;
    const sections = await db
      .select({ id: pageSections.id, type: pageSections.type, sortOrder: pageSections.sortOrder, data: pageSections.data })
      .from(pageSections)
      .where(eq(pageSections.pageId, row.id))
      .orderBy(asc(pageSections.sortOrder));
    return buildHomePage(row, sections);
  });
  return injectReviews(page);
}

/** A stored menu (name + nested items), or null when that menu was never saved. */
export async function readMenu(key: MenuKey): Promise<{ name: string; items: NavItemDto[] } | null> {
  const db = getDb();
  if (!db) return null;
  const [menu] = await db.select({ id: navigationMenus.id, name: navigationMenus.name }).from(navigationMenus).where(eq(navigationMenus.key, key));
  if (!menu) return null;
  const rows = await db
    .select({ id: navigationItems.id, parentId: navigationItems.parentId, label: navigationItems.label, href: navigationItems.href, sortOrder: navigationItems.sortOrder, imageUrl: navigationItems.imageUrl, imageHref: navigationItems.imageHref, imageUrl2: navigationItems.imageUrl2, imageHref2: navigationItems.imageHref2 })
    .from(navigationItems)
    .where(eq(navigationItems.menuId, menu.id));
  const items = rowsToNavTree(rows);
  if (!menuSchema(key).safeParse(items).success) {
    console.error(`[cms] menu "${key}" has invalid items, showing default menu`);
    return null;
  }
  return { name: menu.name, items };
}

export async function loadMenu(key: MenuKey): Promise<{ name: string; items: NavItemDto[] }> {
  const base = await fallback(`menu ${key}`, defaultMenus[key], async () => {
    const menu = await readMenu(key);
    if (!menu) return null;
    return { ...menu, items: await enrichNavItems(menu.items) };
  });
  // If we got here via the fallback path (DB error or no saved menu), enrich the defaults too.
  if (base === defaultMenus[key]) {
    return { ...base, items: await enrichNavItems(base.items) };
  }
  return base;
}

export async function readContact(): Promise<SiteContact | null> {
  const db = getDb();
  if (!db) return null;
  const [block] = await db
    .select({ data: contentBlocks.data })
    .from(contentBlocks)
    .where(and(eq(contentBlocks.key, CONTACT_KEY), eq(contentBlocks.status, "published")));
  if (!block) return null;
  const parsed = contactSchema.safeParse(block.data);
  if (!parsed.success) {
    console.error("[cms] contact details are invalid, showing default contact details");
    return null;
  }
  return parsed.data;
}

export function loadContact(): Promise<SiteContact> {
  return fallback("contact details", defaultContact, readContact);
}
