import type { CmsBlockDto, ProductDto } from "@dec-walls/types";
import Image from "next/image";
import Link from "next/link";
import { Award, BadgeCheck, ShieldCheck, Star, Truck, type LucideIcon } from "lucide-react";
import { AnnouncementTicker } from "@/components/layout/announcement-ticker";
import { FREE_DELIVERY_THRESHOLD, formatRs } from "@/lib/money";
import { ProductCard } from "@/components/product/product-card";
import { Reveal } from "@/components/motion/reveal";
import { resolveProductGridBlock } from "@dec-walls/domain/cms";
import { HeroCarousel, type HeroSlide } from "@/components/cms/hero-carousel";
import { CategoryShowcase } from "@/components/cms/category-showcase";
import { CategoryScrollGallery } from "@/components/cms/category-scroll-gallery";
import { VideoShowcase } from "@/components/cms/video-showcase";
import { CollectionTabs } from "@/components/cms/collection-tabs";
import { NewsletterSignup } from "@/components/cms/newsletter-signup";
import { CustomerVoices } from "@/components/cms/customer-voices";
import { TrustStrip } from "@/components/cms/trust-strip";
import { CustomerCare } from "@/components/cms/customer-care";
import { FramedWallArt } from "@/components/cms/framed-wall-art";
import { MadeByUs } from "@/components/cms/made-by-us";
import { CustomCalligraphy, ShopBy } from "@/components/cms/shop-by";
import type { SectionData } from "@dec-walls/validation/cms";
import { loadPublicPaymentConfig } from "@/app/api/payments/_load-config";
import { isNewDesign } from "@/lib/landing-design";
import { badgePercent, bestDiscount, featuredProducts, MIN_ROW_PRODUCTS } from "@/lib/landing-content";
import { PromoBanner, type PromoBannerData } from "@/components/cms/promo-banner";

/**
 * Only what a product card shows. Section props are sent to the browser inside the page, and full products
 * (gallery, specs, descriptions, repeated in every tab) made the home page very heavy.
 */
function forCards(products: ProductDto[]): ProductDto[] {
  return products.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: null,
    status: p.status,
    price: p.price,
    compareAtPrice: p.compareAtPrice,
    primaryImageUrl: p.primaryImageUrl,
    hoverImageUrl: p.hoverImageUrl,
    label: p.label,
  }));
}

/** Longest row the new design sends to the browser; "View all" opens the rest. */
const ROW_LIMIT = 12;

/** Products for a home page row. The new design leaves out unsuitable photos and shortens long rows. */
async function rowProducts(collectionSlug: string): Promise<ProductDto[]> {
  const products = await resolveProductGridBlock(collectionSlug);
  return forCards(isNewDesign ? featuredProducts(products).slice(0, ROW_LIMIT) : products);
}

/** A tile keeps its "50%" badge only while something in that collection really is that much off. */
async function withHonestBadges(tiles: Tile[]): Promise<Tile[]> {
  return Promise.all(
    tiles.map(async (tile) => {
      const promised = badgePercent(tile.badge);
      if (promised === null) return tile;
      const slug = tile.href.match(/^\/collections\/([^/?#]+)/)?.[1];
      const real = slug ? bestDiscount(await resolveProductGridBlock(slug)) : 0;
      return real >= promised ? tile : { ...tile, badge: undefined };
    }),
  );
}

/** Heading for a product section that was saved without one. */
const GRID_TITLES: Record<string, string> = { sale: "On sale", "new-in": "New in" };

type Review = { name: string; location?: string; rating: number; quote: string };

type Tile = { label: string; href: string; image: string; badge?: string; ctaLabel?: string };

/**
 * Centered eyebrow + heading, then a row of category cards that pins and
 * pans horizontally as the page scrolls (desktop/tablet) — see
 * CategoryScrollGallery for the ScrollTrigger mechanics.
 */
function CategorySection({ heading, tiles }: { heading?: string; tiles: Tile[] }) {
  return (
    <section className="bg-paper">
      <CategoryScrollGallery
        eyebrow={heading || "Explore Our Collections"}
        tiles={tiles}
      />
    </section>
  );
}

type TrustBadgeItem = { icon: string; label: string };

const TRUST_BADGE_ICONS: Record<string, LucideIcon> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  award: Award,
  "badge-check": BadgeCheck,
};

function TrustBadges({ items }: { items: TrustBadgeItem[] }) {
  return (
    <section className="bg-paper px-4 py-10 sm:px-6 md:px-8 lg:px-12">
      <div className="mx-auto grid max-w-[1410px] grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {items.map((item) => {
          const Icon = TRUST_BADGE_ICONS[item.icon] ?? ShieldCheck;
          return (
            <Reveal
              key={item.label}
              as="div"
              className="flex flex-col items-center gap-3 rounded-xl bg-canvas px-6 py-10 text-center"
            >
              <Icon size={24} strokeWidth={1.75} className="text-[#a85a24]" />
              <span className="text-[15px] font-medium leading-snug text-ink">
                {item.label}
                {/* Delivery is only free above a total, so the badge says so */}
                {item.icon === "truck" ? (
                  <span className="mt-1 block text-[14px] font-normal text-body">On orders over {formatRs(FREE_DELIVERY_THRESHOLD)}</span>
                ) : null}
              </span>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function CustomerReviews({
  eyebrow,
  heading,
  subtitle,
  reviews,
}: {
  eyebrow?: string;
  heading: string;
  subtitle?: string;
  reviews: Review[];
}) {
  return (
    <section className="bg-canvas px-4 py-16 sm:px-6 md:px-8 md:py-20 lg:px-12">
      <div className="mx-auto max-w-[1410px]">
        <div className="mx-auto mb-12 max-w-2xl text-center md:mb-14">
          {eyebrow ? (
            <p className="mb-2 text-[14px] font-medium text-[#a85a24]">
              {eyebrow}
            </p>
          ) : null}
          <h2 className="text-[length:var(--page-title-size)] font-medium leading-[1.3] tracking-[var(--heading-letter-spacing)] text-ink">
            {heading}
          </h2>
          {subtitle ? (
            <p className="mx-auto mt-3 text-[length:var(--base-font-size)] leading-[28px] text-body">
              {subtitle}
            </p>
          ) : null}
        </div>

        {/* Phones: a swipeable row (one card and a peek of the next). Larger screens: a grid. */}
        <div className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-4 px-4 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 [&::-webkit-scrollbar]:hidden">
          {reviews.map((review, index) => (
            <Reveal
              key={review.name}
              as="div"
              delayMs={Math.min(index, 5) * 70}
              className="flex h-full w-[84%] shrink-0 snap-start flex-col rounded-lg border border-line-soft bg-paper p-6 shadow-[0_1px_2px_rgba(17,17,17,0.04)] sm:w-auto"
            >
              <div className="mb-3 flex gap-1 text-[#a85a24]">
                {Array.from({ length: 5 }).map((_, starIndex) => (
                  <Star
                    key={starIndex}
                    size={15}
                    strokeWidth={1.5}
                    fill={starIndex < review.rating ? "currentColor" : "none"}
                  />
                ))}
              </div>
              <p className="flex-1 text-[14px] leading-[24px] text-body">
                &ldquo;{review.quote}&rdquo;
              </p>
              <div className="mt-5 flex items-center gap-3 border-t border-line-soft pt-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink text-[12px] font-semibold uppercase text-white">
                  {review.name
                    .split(" ")
                    .map((part) => part[0])
                    .slice(0, 2)
                    .join("")}
                </span>
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.04em] text-ink">
                    {review.name}
                  </p>
                  {review.location ? (
                    <p className="text-[12px] text-body">{review.location}</p>
                  ) : null}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

async function ProductGrid({
  title,
  subtitle,
  collectionSlug,
}: {
  title: string;
  subtitle?: string;
  collectionSlug: string;
}) {
  const products = (await rowProducts(collectionSlug)).slice(0, 8);
  if (products.length < (isNewDesign ? MIN_ROW_PRODUCTS : 1)) return null;
  return (
    <Reveal as="section" className="bg-paper px-[var(--space-15)] py-[60px] md:px-[var(--full-width-padding)]">
      <div className="mb-[var(--space-30)] text-center">
        <h2 className="text-[length:var(--page-title-size)] font-medium leading-[1.3] tracking-[var(--heading-letter-spacing)] text-ink">
          {title}
        </h2>
        {subtitle ? (
          <p className="mx-auto mt-[var(--space-10)] max-w-xl text-[length:var(--base-font-size)] leading-[28px] text-body">
            {subtitle}
          </p>
        ) : null}
      </div>
      {/* Fewer products than columns sit in the middle instead of leaving a gap on the right. */}
      <div className="mx-auto flex max-w-[1410px] flex-wrap justify-center gap-x-[var(--space-15)] gap-y-[var(--space-30)] md:gap-x-[var(--space-30)]">
        {products.map((product, index) => (
          <Reveal key={product.id} delayMs={index * 70} className="w-[calc((100%-var(--space-15))/2)] md:w-[calc((100%-2*var(--space-30))/3)] lg:w-[calc((100%-3*var(--space-30))/4)]">
            <ProductCard product={product} />
          </Reveal>
        ))}
      </div>
      <div className="mt-10 text-center">
        <Link
          href={`/collections/${collectionSlug}`}
          className="inline-block rounded-pill border border-ink/30 bg-paper px-10 py-[14px] text-[14px] font-medium text-ink transition-all duration-[0.4s] hover:border-ink hover:bg-ink hover:text-white"
        >
          View all
        </Link>
      </div>
    </Reveal>
  );
}

export async function CmsBlockRenderer({ block }: { block: CmsBlockDto }) {
  switch (block.type) {
    case "announcement": {
      const msgs =
        (block.data.messages as string[] | undefined) ??
        (block.data.text ? [String(block.data.text)] : []);
      return msgs.length > 0 ? <AnnouncementTicker messages={msgs} /> : null;
    }
    case "hero": {
      // Slides are validated when they're saved and again when they're read (see @dec-walls/validation/cms).
      const heroSlides = (block.data.slides as HeroSlide[] | undefined) ?? [];
      if (!heroSlides.length) return null;
      return <HeroCarousel slides={heroSlides} />;
    }
    case "banner": {
      const tiles = (block.data.tiles as Tile[]) ?? [];
      return <CategorySection heading={block.data.heading as string | undefined} tiles={isNewDesign ? await withHonestBadges(tiles) : tiles} />;
    }
    case "collection_tabs": {
      const savedTabs =
        (block.data.tabs as { label: string; collectionSlug: string }[]) ?? [];
      // Pre-fetch every tab so switching is instant on the client.
      const sets = await Promise.all(
        savedTabs.map((tab) => rowProducts(tab.collectionSlug)),
      );
      const productsBySlug: Record<string, ProductDto[]> = {};
      savedTabs.forEach((tab, i) => {
        productsBySlug[tab.collectionSlug] = sets[i] ?? [];
      });
      const tabs = isNewDesign
        ? savedTabs.filter((tab) => (productsBySlug[tab.collectionSlug]?.length ?? 0) >= MIN_ROW_PRODUCTS)
        : savedTabs;
      if (isNewDesign && !tabs.length) return null;
      const heading = block.data.heading
        ? String(block.data.heading)
        : isNewDesign && tabs.length === 1
          ? (GRID_TITLES[tabs[0].collectionSlug] ?? tabs[0].label)
          : undefined;
      return (
        <Reveal as="div">
          <CollectionTabs tabs={tabs} productsBySlug={productsBySlug} heading={heading} />
        </Reveal>
      );
    }
    case "product_grid":
      return (
        <ProductGrid
          title={String(block.data.title ?? GRID_TITLES[String(block.data.collectionSlug)] ?? "Products")}
          subtitle={
            block.data.subtitle ? String(block.data.subtitle) : undefined
          }
          collectionSlug={String(block.data.collectionSlug ?? "new-in")}
        />
      );
    case "video":
      return (
        <Reveal as="section" className="relative min-h-[50vh] w-full overflow-hidden bg-ink">
          <Image
            src={String(block.data.posterUrl ?? "/home/video-poster.jpg")}
            alt=""
            fill
            sizes="100vw"
            className="object-cover opacity-90 transition-transform duration-[1.2s] ease-[ease] hover:scale-[1.03]"
          />
        </Reveal>
      );
    case "rich_text":
      return null;
    case "promo_banner":
      // Validated on save and again on read; hides itself after its end date.
      return <PromoBanner data={block.data as unknown as PromoBannerData} />;
    case "newsletter":
      return (
        <NewsletterSignup
          eyebrow={block.data.eyebrow ? String(block.data.eyebrow) : undefined}
          heading={String(block.data.heading ?? "Join our newsletter")}
          subtitle={block.data.subtitle ? String(block.data.subtitle) : undefined}
          placeholder={block.data.placeholder ? String(block.data.placeholder) : undefined}
          ctaLabel={block.data.ctaLabel ? String(block.data.ctaLabel) : undefined}
        />
      );
    case "customer_reviews":
      if (isNewDesign) return <CustomerVoices heading={String(block.data.heading)} saved={(block.data.reviews as Review[]) ?? []} />;
      return (
        <CustomerReviews
          eyebrow={block.data.eyebrow ? String(block.data.eyebrow) : undefined}
          heading={String(block.data.heading ?? "What Our Customers Say")}
          subtitle={block.data.subtitle ? String(block.data.subtitle) : undefined}
          reviews={(block.data.reviews as Review[]) ?? []}
        />
      );
    case "trust_badges":
      if (isNewDesign) return <TrustStrip items={(block.data.items as SectionData<"trust_badges">["items"]) ?? []} cashOnDelivery={(await loadPublicPaymentConfig()).cod.enabled === true} />;
      return <TrustBadges items={(block.data.items as TrustBadgeItem[]) ?? []} />;
    case "video_showcase":
      return (
        <VideoShowcase
          videoSrc={String(block.data.videoSrc ?? "/videos/wall-art-showcase.mp4")}
          videoSrcMobile={block.data.videoSrcMobile ? String(block.data.videoSrcMobile) : undefined}
          posterSrc={String(block.data.posterSrc ?? "/home/video-poster.jpg")}
          heading={block.data.heading ? String(block.data.heading) : undefined}
          description={block.data.description ? String(block.data.description) : undefined}
          cta={block.data.cta ? (block.data.cta as { label: string; href: string }) : undefined}
        />
      );
    case "category_showcase": {
      const collectionSlug = String(block.data.collectionSlug ?? "new-in");
      const nav = (block.data.categoryNav as { label: string; href: string }[]) ?? [];
      // Pre-fetch products for every nav category so the client can switch without a network call
      const slugs = Array.from(
        new Set([
          collectionSlug,
          ...nav.map((item) => item.href.split("/").pop() ?? ""),
        ]).values(),
      ).filter(Boolean);
      const allProductSets = await Promise.all(slugs.map((s) => rowProducts(s)));
      const productsBySlug: Record<string, ProductDto[]> = {};
      slugs.forEach((s, i) => { productsBySlug[s] = allProductSets[i] ?? []; });
      return (
        <CategoryShowcase
          bannerImage={String(block.data.bannerImage ?? "/home/hero-1.jpg")}
          heading={String(block.data.heading ?? "Collection")}
          ctaHref={String(block.data.ctaHref ?? `/collections/${collectionSlug}`)}
          ctaLabel={block.data.ctaLabel ? String(block.data.ctaLabel) : undefined}
          categoryTitle={String(block.data.categoryTitle ?? block.data.heading ?? "Shop")}
          // Two of the saved tabs only have photos from another shop, so they would open empty.
          categoryNav={isNewDesign ? nav.filter((item) => productsBySlug[item.href.split("/").pop() ?? ""]?.length) : nav}
          defaultSlug={collectionSlug}
          productsBySlug={productsBySlug}
        />
      );
    }
    // The new design's own sections. Their data is checked when it is saved and again when it is read.
    case "shop_by_room":
      return <ShopBy {...(block.data as SectionData<"shop_by_room">)} />;
    case "made_by_us":
      return <MadeByUs {...(block.data as SectionData<"made_by_us">)} />;
    case "framed_wall_art":
      return <FramedWallArt {...(block.data as SectionData<"framed_wall_art">)} />;
    case "custom_piece":
      return <CustomCalligraphy {...(block.data as SectionData<"custom_piece">)} />;
    case "customer_care":
      return <CustomerCare {...(block.data as SectionData<"customer_care">)} />;
    default:
      return null;
  }
}
