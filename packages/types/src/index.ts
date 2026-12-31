export type Money = {
  amount: number;
  currency: string;
};

export type PublishStatus = "draft" | "published" | "scheduled";

export type StaffRole =
  | "super_admin"
  | "admin"
  | "manager"
  | "editor"
  | "inventory_manager"
  | "support";

export type Permission =
  | "products.read"
  | "products.write"
  | "inventory.read"
  | "inventory.write"
  | "orders.read"
  | "orders.write"
  | "customers.read"
  | "customers.write"
  | "cms.read"
  | "cms.write"
  | "cms.publish"
  | "media.read"
  | "media.write"
  | "users.read"
  | "users.write"
  | "settings.read"
  | "settings.write"
  | "analytics.read";

export type ProductDto = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  status: PublishStatus;
  price: Money;
  compareAtPrice: Money | null;
  primaryImageUrl: string | null;
  hoverImageUrl: string | null;
  galleryImageUrls?: string[];
  label: string | null;
  categorySlug?: string;
  collectionSlugs?: string[];
  variants?: ProductVariantDto[];
  material?: string | null;
  color?: string | null;
  /** Product type key (see @dec-walls/domain/catalog/product-types). Absent reads as "decor". */
  productType?: string;
  /** What the main option is called on the page, like "Size" or "Set". */
  optionLabel?: string;
  /** Spec values keyed by the product type's spec field keys. */
  specs?: Record<string, string>;
  /** Priced add-on groups, for now a Frame priced per variant title. */
  addons?: AddonGroupDto[];
};

export type AddonGroupDto = {
  group: string;
  required: boolean;
  options: { label: string; prices: Record<string, number> }[];
};

/** An add-on chosen on an order line, with the price charged. */
export type OrderLineAddonDto = { group: string; label: string; price: number };

export type ProductVariantDto = {
  id: string;
  productId: string;
  sku: string;
  title: string;
  price: Money;
  compareAtPrice: Money | null;
  inventoryQuantity: number;
  isActive: boolean;
  sortOrder: number;
};

export type CategoryDto = {
  id: string;
  slug: string;
  name: string;
  parentId: string | null;
};

export type CollectionDto = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
};

export type CartItemDto = {
  id: string;
  variantId: string;
  productId: string;
  title: string;
  quantity: number;
  unitPrice: Money;
  imageUrl: string | null;
};

export type CartDto = {
  id: string;
  items: CartItemDto[];
  subtotal: Money;
};

export type OrderStatus =
  | "pending"
  | "paid"
  | "fulfilled"
  | "cancelled"
  | "refunded";

export type OrderDto = {
  id: string;
  number: string;
  status: OrderStatus;
  total: Money;
  createdAt: string;
};

export type CmsBlockType =
  | "announcement"
  | "hero"
  | "video"
  | "collection_tabs"
  | "banner"
  | "product_grid"
  | "newsletter"
  | "rich_text"
  | "category_showcase"
  | "video_showcase"
  | "customer_reviews"
  | "trust_badges"
  | "promo_banner"
  | "shop_by_room"
  | "made_by_us"
  | "framed_wall_art"
  | "custom_piece"
  | "customer_care";

export type CmsBlockDto = {
  id: string;
  type: CmsBlockType;
  sortOrder: number;
  data: Record<string, unknown>;
};

export type CmsPageDto = {
  id: string;
  slug: string;
  title: string;
  status: PublishStatus;
  seoTitle: string | null;
  seoDescription: string | null;
  blocks: CmsBlockDto[];
  /** True once the home page was saved with the new design's sections: its order and content are then shown as saved. */
  arranged?: boolean;
};

export type NavItemDto = {
  id: string;
  label: string;
  href: string;
  children: NavItemDto[];
  imageUrl?: string | null;
  imageHref?: string | null;
  imageUrl2?: string | null;
  imageHref2?: string | null;
};

export type MediaAssetDto = {
  id: string;
  url: string;
  alt: string | null;
  mimeType: string;
  width: number | null;
  height: number | null;
};

export type Paginated<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
};
