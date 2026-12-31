import { getProductBySlug } from "@dec-walls/domain/catalog";
import { resolveProductGridBlock } from "@dec-walls/domain/cms";
import type { ProductDto } from "@dec-walls/types";
import type { SectionData } from "@dec-walls/validation/cms";
import { FramedWallArtView } from "@/components/cms/framed-wall-art-view";
import { featuredProducts } from "@/lib/landing-content";
import { formatRs } from "@/lib/money";

/** A chosen product that is on sale now: from the section's collection when it is there, else looked up. */
async function published(slug: string, collection: ProductDto[]): Promise<ProductDto | null> {
  const found = collection.find((product) => product.slug === slug) ?? (await getProductBySlug(slug).catch(() => null));
  return found?.status === "published" ? found : null;
}

/** One framed piece at a time, which changes as the page scrolls, or with the thumbnails on a phone. */
export async function FramedWallArt({ heading, pieces, collectionSlug, ctaLabel }: SectionData<"framed_wall_art">) {
  const collection = await resolveProductGridBlock(collectionSlug);
  const chosen = (
    await Promise.all(
      pieces.map(async ({ productSlug, image }) => {
        const product = await published(productSlug, collection);
        return product ? [{ product, image }] : [];
      }),
    )
  ).flat();

  // A piece that left the shop is replaced by the next in the collection, shown with its product photo.
  const spare = featuredProducts(collection)
    .filter((product) => product.primaryImageUrl && !chosen.some((piece) => piece.product.id === product.id))
    .map((product) => ({ product, image: product.primaryImageUrl! }));
  const shown = [...chosen, ...spare].slice(0, pieces.length);
  if (shown.length < 2) return null;

  return (
    <FramedWallArtView
      heading={heading}
      collectionHref={`/collections/${collectionSlug}`}
      collectionLabel={ctaLabel}
      pieces={shown.map(({ product, image }, index) => ({
        id: `${product.id}-${index}`,
        name: product.name,
        href: `/products/${product.slug}`,
        image,
        price: formatRs(product.price.amount, product.price.currency),
      }))}
    />
  );
}
