import { homeProducts } from "../seed/products";
import type {
  CategoryDto,
  CollectionDto,
  Paginated,
  ProductDto,
  ProductVariantDto,
} from "@dec-walls/types";
import type { PaginationInput } from "@dec-walls/validation";
import { mainNav } from "../cms/navigation";
import { defaultTypeForSlugs, getProductType } from "./product-types";
import { parseAddonGroups } from "./addons";
import { REVIEW_APPROVED, REVIEW_REPLY_PREFIX, replyText, reviewerName } from "./reviews";
import { getDb } from "@dec-walls/db/client";
import { eq, inArray, and, desc, sql } from "drizzle-orm";
import {
  products as productsTable,
  productImages,
  productVariants as productVariantsTable,
  collectionProducts as collectionProductsTable,
  collections as collectionsTable,
  categoryProducts as categoryProductsTable,
  categories as categoriesTable,
  reviews as reviewsTable,
  customers as customersTable,
  settings as settingsTable,
} from "@dec-walls/db/schema";

// ── seed fallbacks ────────────────────────────────────────────────────────────

function categoriesFromNav(): CategoryDto[] {
  const map = new Map<string, CategoryDto>();
  const walk = (items: typeof mainNav, parentId: string | null) => {
    for (const item of items) {
      if (item.id === "home") continue;
      if (!map.has(item.id)) {
        map.set(item.id, {
          id: `c-${item.id}`,
          slug: item.id,
          name: item.label,
          parentId: parentId ? `c-${parentId}` : null,
        });
      }
      walk(item.children, item.id);
    }
  };
  walk(mainNav, null);
  return [...map.values()];
}

const seedCategories = categoriesFromNav();

function titleCase(label: string) {
  return label.toLowerCase().replace(/\b[a-z]/g, (l) => l.toUpperCase());
}

function collectionsFromNav(): CollectionDto[] {
  const map = new Map<string, CollectionDto>();
  const walk = (items: typeof mainNav) => {
    for (const item of items) {
      const slug = item.href.match(/^\/collections\/([^/]+)$/)?.[1];
      if (slug && !map.has(slug)) {
        const name = titleCase(item.label);
        map.set(slug, {
          id: `col-${slug}`,
          slug,
          name,
          description:
            slug === "new-in"
              ? "Shop the latest arrivals in bedding, home decor, and more."
              : slug === "sale"
                ? "Shop marked down home textiles and decor at Dec Walls."
                : `Shop ${name} online at Dec Walls. Explore home textiles and decor with delivery across Pakistan.`,
        });
      }
      walk(item.children);
    }
  };
  walk(mainNav);
  for (const [slug, name] of [
    ["bath", "Bath"],
    ["dining", "Dining"],
    ["living", "Living"],
    ["coverlets", "Coverlets"],
  ]) {
    if (!map.has(slug)) {
      map.set(slug, {
        id: `col-${slug}`,
        slug,
        name,
        description: `Shop ${name.toLowerCase()} online at Dec Walls.`,
      });
    }
  }
  return [...map.values()];
}

const seedCollections = collectionsFromNav();

// ── DB → DTO helpers ──────────────────────────────────────────────────────────

type DbProduct = typeof productsTable.$inferSelect;
type DbImage = typeof productImages.$inferSelect;

function isOnSale(row: DbProduct): boolean {
  return row.compareAtAmount !== null && parseFloat(row.compareAtAmount) > parseFloat(row.priceAmount);
}

function mapProduct(
  row: DbProduct,
  images: DbImage[],
  collectionSlugs: string[],
  categorySlug: string | undefined,
): ProductDto {
  const primary = images.find((i) => i.isPrimary);
  const hover = images.find((i) => i.isHover);
  const gallery = images
    .filter((i) => !i.isPrimary && !i.isHover)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((i) => i.url);
  // Products saved before types existed take their type from their category, or else from
  // their most specific collection (bedding products often have only a collection).
  const type = getProductType(row.productType ?? defaultTypeForSlugs([categorySlug, ...[...collectionSlugs].reverse()]));

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description ?? null,
    status: row.status as ProductDto["status"],
    price: { amount: parseFloat(row.priceAmount), currency: row.priceCurrency },
    // Only a higher old price is a sale.
    compareAtPrice: isOnSale(row)
      ? { amount: parseFloat(row.compareAtAmount!), currency: row.priceCurrency }
      : null,
    primaryImageUrl: primary?.url ?? null,
    hoverImageUrl: hover?.url ?? null,
    galleryImageUrls: gallery.length ? gallery : undefined,
    label: row.label ?? null,
    categorySlug,
    collectionSlugs,
    material: row.material ?? null,
    color: row.color ?? null,
    productType: type.key,
    optionLabel: row.optionLabel?.trim() || type.defaultOptionLabel,
    specs: cleanSpecs(row.specs),
    addons: parseAddonGroups(row.addons),
  };
}

function cleanSpecs(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (typeof raw === "string" && raw.trim()) out[key] = raw.trim();
  }
  return out;
}

// ── public API ────────────────────────────────────────────────────────────────

export async function listProducts(
  input: PaginationInput = { page: 1, pageSize: 24 },
): Promise<Paginated<ProductDto>> {
  const db = getDb();
  const page = input.page ?? 1;
  const pageSize = input.pageSize ?? 24;

  if (!db) {
    let items = homeProducts.filter((p) => p.status === "published");
    if (input.q) {
      const q = input.q.toLowerCase();
      items = items.filter((p) => p.name.toLowerCase().includes(q));
    }
    const start = (page - 1) * pageSize;
    return { items: items.slice(start, start + pageSize), page, pageSize, total: items.length };
  }

  let rows = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.status, "published"));

  if (input.q) {
    const q = input.q.toLowerCase();
    rows = rows.filter((r) => r.name.toLowerCase().includes(q));
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  const ids = pageRows.map((r) => r.id);

  const [allImages, colLinks, catLinks] = await Promise.all([
    ids.length ? db.select().from(productImages).where(inArray(productImages.productId, ids)) : [],
    ids.length
      ? db
          .select({ productId: collectionProductsTable.productId, slug: collectionsTable.slug })
          .from(collectionProductsTable)
          .innerJoin(collectionsTable, eq(collectionsTable.id, collectionProductsTable.collectionId))
          .where(inArray(collectionProductsTable.productId, ids))
      : [],
    ids.length
      ? db
          .select({ productId: categoryProductsTable.productId, slug: categoriesTable.slug })
          .from(categoryProductsTable)
          .innerJoin(categoriesTable, eq(categoriesTable.id, categoryProductsTable.categoryId))
          .where(inArray(categoryProductsTable.productId, ids))
      : [],
  ]);

  const imgMap = new Map<string, DbImage[]>();
  for (const img of allImages) {
    if (!imgMap.has(img.productId)) imgMap.set(img.productId, []);
    imgMap.get(img.productId)!.push(img);
  }
  const colMap = new Map<string, string[]>();
  for (const c of colLinks) {
    if (!colMap.has(c.productId)) colMap.set(c.productId, []);
    colMap.get(c.productId)!.push(c.slug);
  }
  const catMap = new Map<string, string>();
  for (const c of catLinks) catMap.set(c.productId, c.slug);

  const items = pageRows.map((r) =>
    mapProduct(r, imgMap.get(r.id) ?? [], colMap.get(r.id) ?? [], catMap.get(r.id)),
  );

  return { items, page, pageSize, total };
}

/** Every published product's address and last change, for the sitemap. Not paged, so none are left out. */
export async function listPublishedProductLinks(): Promise<{ slug: string; updatedAt: Date | null }[]> {
  const db = getDb();
  if (!db) return homeProducts.filter((p) => p.status === "published").map((p) => ({ slug: p.slug, updatedAt: null }));
  return db
    .select({ slug: productsTable.slug, updatedAt: productsTable.updatedAt })
    .from(productsTable)
    .where(eq(productsTable.status, "published"));
}

export async function getProductBySlug(slug: string): Promise<ProductDto | null> {
  const db = getDb();

  if (!db) return homeProducts.find((p) => p.slug === slug) ?? null;

  const [row] = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.slug, slug));

  if (!row) return null;

  const [images, colLinks, catLinks, variants] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, row.id)),
    db
      .select({ slug: collectionsTable.slug })
      .from(collectionProductsTable)
      .innerJoin(collectionsTable, eq(collectionsTable.id, collectionProductsTable.collectionId))
      .where(eq(collectionProductsTable.productId, row.id)),
    db
      .select({ slug: categoriesTable.slug })
      .from(categoryProductsTable)
      .innerJoin(categoriesTable, eq(categoriesTable.id, categoryProductsTable.categoryId))
      .where(eq(categoryProductsTable.productId, row.id)),
    db
      .select()
      .from(productVariantsTable)
      .where(eq(productVariantsTable.productId, row.id)),
  ]);

  const variantDtos: ProductVariantDto[] = variants
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((v) => ({
      id: v.id,
      productId: v.productId,
      sku: v.sku,
      title: v.title,
      price: { amount: Number(v.priceAmount), currency: v.priceCurrency },
      compareAtPrice: v.compareAtAmount ? { amount: Number(v.compareAtAmount), currency: v.priceCurrency } : null,
      inventoryQuantity: v.inventoryQuantity,
      isActive: v.isActive,
      sortOrder: v.sortOrder ?? 0,
    }));

  return {
    ...mapProduct(row, images, colLinks.map((c) => c.slug), catLinks[0]?.slug),
    variants: variantDtos,
  };
}

export async function listCategories(): Promise<CategoryDto[]> {
  const db = getDb();
  if (!db) return seedCategories;

  const rows = await db.select().from(categoriesTable);
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    parentId: r.parentId,
  }));
}

export async function listCollections(): Promise<CollectionDto[]> {
  const db = getDb();
  if (!db) return seedCollections;

  const rows = await db
    .select()
    .from(collectionsTable)
    .where(eq(collectionsTable.status, "published"));
  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    description: r.description ?? null,
  }));
}

export async function getCollectionProducts(slug: string): Promise<ProductDto[]> {
  const db = getDb();

  if (!db) {
    if (slug === "sale") return homeProducts.filter((p) => p.compareAtPrice);
    if (slug === "new-in") return homeProducts.filter((p) => p.label === "NEW IN");
    const direct = homeProducts.filter(
      (p) => p.categorySlug === slug || p.collectionSlugs?.includes(slug),
    );
    if (direct.length > 0) return direct;
    const terms = slug
      .split("-")
      .filter((t) => t.length > 3 && !["premium", "custom"].includes(t));
    const matches = homeProducts.filter((p) =>
      terms.some((t) => p.name.toLowerCase().includes(t)),
    );
    return matches.length > 0 ? matches : homeProducts.filter((p) => p.status === "published");
  }

  if (slug === "sale") {
    const rows = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.status, "published")));
    const saleRows = rows.filter(isOnSale);
    const ids = saleRows.map((r) => r.id);
    if (!ids.length) return [];
    const [images, colLinks, catLinks] = await Promise.all([
      db.select().from(productImages).where(inArray(productImages.productId, ids)),
      db
        .select({ productId: collectionProductsTable.productId, slug: collectionsTable.slug })
        .from(collectionProductsTable)
        .innerJoin(collectionsTable, eq(collectionsTable.id, collectionProductsTable.collectionId))
        .where(inArray(collectionProductsTable.productId, ids)),
      db
        .select({ productId: categoryProductsTable.productId, slug: categoriesTable.slug })
        .from(categoryProductsTable)
        .innerJoin(categoriesTable, eq(categoriesTable.id, categoryProductsTable.categoryId))
        .where(inArray(categoryProductsTable.productId, ids)),
    ]);
    return buildDtos(saleRows, images, colLinks, catLinks);
  }

  if (slug === "new-in") {
    const rows = await db
      .select()
      .from(productsTable)
      .where(and(eq(productsTable.status, "published")));
    const newIn = rows.filter((r) => r.label === "NEW IN");
    const ids = newIn.map((r) => r.id);
    if (!ids.length) return [];
    const [images, colLinks, catLinks] = await batchRelations(db, ids);
    return buildDtos(newIn, images, colLinks, catLinks);
  }

  // find the collection by slug
  const [collection] = await db
    .select()
    .from(collectionsTable)
    .where(eq(collectionsTable.slug, slug));

  if (!collection) return [];

  const links = await db
    .select({ productId: collectionProductsTable.productId })
    .from(collectionProductsTable)
    .where(eq(collectionProductsTable.collectionId, collection.id));

  const ids = links.map((l) => l.productId);
  if (!ids.length) return [];

  const rows = await db
    .select()
    .from(productsTable)
    .where(and(eq(productsTable.status, "published"), inArray(productsTable.id, ids)));

  const [images, colLinks, catLinks] = await batchRelations(db, rows.map((r) => r.id));
  return buildDtos(rows, images, colLinks, catLinks);
}

export async function listAllProductsAdmin(): Promise<ProductDto[]> {
  const db = getDb();
  if (!db) return homeProducts;
  const rows = await db.select().from(productsTable);
  const ids = rows.map((r) => r.id);
  if (!ids.length) return [];
  const [images, colLinks, catLinks] = await batchRelations(db, ids);
  return buildDtos(rows, images, colLinks, catLinks);
}

// ── private helpers ───────────────────────────────────────────────────────────

type DB = NonNullable<ReturnType<typeof getDb>>;

async function batchRelations(db: DB, ids: string[]) {
  return Promise.all([
    db.select().from(productImages).where(inArray(productImages.productId, ids)),
    db
      .select({ productId: collectionProductsTable.productId, slug: collectionsTable.slug })
      .from(collectionProductsTable)
      .innerJoin(collectionsTable, eq(collectionsTable.id, collectionProductsTable.collectionId))
      .where(inArray(collectionProductsTable.productId, ids)),
    db
      .select({ productId: categoryProductsTable.productId, slug: categoriesTable.slug })
      .from(categoryProductsTable)
      .innerJoin(categoriesTable, eq(categoriesTable.id, categoryProductsTable.categoryId))
      .where(inArray(categoryProductsTable.productId, ids)),
  ]);
}

function buildDtos(
  rows: DbProduct[],
  images: DbImage[],
  colLinks: { productId: string; slug: string }[],
  catLinks: { productId: string; slug: string }[],
): ProductDto[] {
  const imgMap = new Map<string, DbImage[]>();
  for (const img of images) {
    if (!imgMap.has(img.productId)) imgMap.set(img.productId, []);
    imgMap.get(img.productId)!.push(img);
  }
  const colMap = new Map<string, string[]>();
  for (const c of colLinks) {
    if (!colMap.has(c.productId)) colMap.set(c.productId, []);
    colMap.get(c.productId)!.push(c.slug);
  }
  const catMap = new Map<string, string>();
  for (const c of catLinks) catMap.set(c.productId, c.slug);

  return rows.map((r) =>
    mapProduct(r, imgMap.get(r.id) ?? [], colMap.get(r.id) ?? [], catMap.get(r.id)),
  );
}

// ── Reviews ───────────────────────────────────────────────────────────────────

export interface ReviewDto {
  id: string;
  rating: number;
  title: string | null;
  body: string | null;
  /** Public name only: first name and last initial. */
  customerName: string;
  /** The reviewer has a paid or delivered order for this product. */
  verifiedPurchase: boolean;
  createdAt: string;
  /** The shop's public answer, when there is one. */
  reply: string | null;
}

/** Joins a review to the shop's reply. */
export const reviewReplyJoin = sql`${settingsTable.key} = ${REVIEW_REPLY_PREFIX}::text || ${reviewsTable.id}::text`;

/** True when the reviewer has a paid or delivered order for the reviewed product. */
const verifiedPurchase = sql<boolean>`exists (
  select 1 from order_items oi join orders o on o.id = oi.order_id
  where oi.product_id = ${reviewsTable.productId}
    and o.customer_id = ${reviewsTable.customerId}
    and o.status in ('paid', 'fulfilled')
)`;

export interface StoreReviewDto extends Omit<ReviewDto, "reply"> {
  product: { name: string; slug: string; imageUrl: string | null };
}

/** The newest approved reviews across published products, with the average and count of all of them. */
export async function getStoreReviews(limit: number): Promise<{ reviews: StoreReviewDto[]; average: number; count: number }> {
  const db = getDb();
  if (!db) return { reviews: [], average: 0, count: 0 };
  const shown = and(eq(reviewsTable.isApproved, REVIEW_APPROVED), eq(productsTable.status, "published"));
  const [rows, [totals]] = await Promise.all([
    db
      .select({
        id: reviewsTable.id,
        rating: reviewsTable.rating,
        title: reviewsTable.title,
        body: reviewsTable.body,
        customerName: customersTable.fullName,
        createdAt: reviewsTable.createdAt,
        verifiedPurchase,
        productName: productsTable.name,
        productSlug: productsTable.slug,
        imageUrl: sql<string | null>`(
          select pi.url from product_images pi
          where pi.product_id = ${reviewsTable.productId}
          order by pi.is_primary desc, pi.sort_order asc
          limit 1
        )`,
      })
      .from(reviewsTable)
      .innerJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
      .leftJoin(customersTable, eq(reviewsTable.customerId, customersTable.id))
      .where(and(shown, sql`length(trim(coalesce(${reviewsTable.body}, ''))) > 0`))
      .orderBy(desc(reviewsTable.createdAt))
      .limit(limit),
    db
      .select({ average: sql<number>`coalesce(avg(${reviewsTable.rating}), 0)::float8`, count: sql<number>`count(*)::int` })
      .from(reviewsTable)
      .innerJoin(productsTable, eq(reviewsTable.productId, productsTable.id))
      .where(shown),
  ]);
  return {
    reviews: rows.map(({ productName, productSlug, imageUrl, ...row }) => ({
      ...row,
      customerName: reviewerName(row.customerName),
      createdAt: row.createdAt.toISOString(),
      verifiedPurchase: Boolean(row.verifiedPurchase),
      product: { name: productName, slug: productSlug, imageUrl },
    })),
    average: totals?.average ?? 0,
    count: totals?.count ?? 0,
  };
}

export async function getProductReviews(productId: string): Promise<ReviewDto[]> {
  const db = getDb();
  if (!db) return [];
  const rows = await db
    .select({
      id: reviewsTable.id,
      rating: reviewsTable.rating,
      title: reviewsTable.title,
      body: reviewsTable.body,
      customerName: customersTable.fullName,
      createdAt: reviewsTable.createdAt,
      verifiedPurchase,
      reply: settingsTable.value,
    })
    .from(reviewsTable)
    .leftJoin(customersTable, eq(reviewsTable.customerId, customersTable.id))
    .leftJoin(settingsTable, reviewReplyJoin)
    .where(and(eq(reviewsTable.productId, productId), eq(reviewsTable.isApproved, REVIEW_APPROVED)))
    .orderBy(desc(reviewsTable.createdAt));
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    customerName: reviewerName(r.customerName),
    createdAt: r.createdAt.toISOString(),
    verifiedPurchase: Boolean(r.verifiedPurchase),
    reply: replyText(r.reply),
  }));
}
