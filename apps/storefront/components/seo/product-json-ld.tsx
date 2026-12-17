import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, productJsonLd } from "@/lib/seo/metadata";
import { productDescription } from "@/lib/seo/text";
import { activeVariants, openingPrice } from "@/lib/variants";
import type { CollectionDto, ProductDto } from "@dec-walls/types";

export function ProductStructuredData({ product, collection, reviews }: {
  product: ProductDto;
  collection?: Pick<CollectionDto, "name" | "slug">;
  reviews: { rating: number }[];
}) {
  const images = [product.primaryImageUrl, product.hoverImageUrl, ...(product.galleryImageUrls ?? [])];
  const variants = activeVariants(product);
  return (
    <>
      <JsonLd
        data={productJsonLd({
          name: product.name,
          description: productDescription(product),
          slug: product.slug,
          sku: (variants.find((v) => v.title !== "Default") ?? variants[0])?.sku,
          price: { amount: openingPrice(product), currency: product.price.currency },
          imageUrls: [...new Set(images.filter((url): url is string => Boolean(url)))],
          reviews,
        })}
      />
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          ...(collection ? [{ name: collection.name, path: `/collections/${collection.slug}` }] : []),
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />
    </>
  );
}
