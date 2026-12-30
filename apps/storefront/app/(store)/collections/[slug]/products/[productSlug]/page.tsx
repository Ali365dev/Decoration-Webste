import { ProductExperience } from "@/components/product/product-experience";
import { ProductStructuredData } from "@/components/seo/product-json-ld";
import { getCollections, loadRelatedProducts, getVisibleProduct } from "@/lib/product-page";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { productDescription } from "@/lib/seo/text";
import { getProductReviews } from "@dec-walls/domain/catalog";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import productStyles from "@/components/product/product-detail.module.css";

type Props = { params: Promise<{ slug: string; productSlug: string }> };

// Prepared on the first visit, then served at once and refreshed in the background each minute.
export const revalidate = 60;
export async function generateStaticParams() {
  return [];
}

async function resolveProduct(productSlug: string) {
  return getVisibleProduct(productSlug === "fpbs-199" ? "silk-plain-bed-sheet-set" : productSlug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { productSlug } = await params;
  const product = await resolveProduct(productSlug);
  if (!product) return { title: "Product not found" };
  // The same product opens under every collection it is in. One address is named as the original,
  // so search engines don't treat them as copies competing with each other.
  return buildPageMetadata({
    title: product.name,
    description: productDescription(product),
    path: `/products/${product.slug}`,
    imageUrl: product.primaryImageUrl,
  });
}

export default async function CollectionProductPage({ params }: Props) {
  const { slug, productSlug } = await params;
  const [product, collections] = await Promise.all([resolveProduct(productSlug), getCollections()]);
  if (!product) notFound();
  const collection = collections.find((item) => item.slug === slug);
  // Any made-up or removed collection would otherwise open as yet another copy of the product.
  if (!collection) permanentRedirect(`/products/${product.slug}`);
  const [recommendedProducts, reviews] = await Promise.all([
    loadRelatedProducts(product),
    getProductReviews(product.id),
  ]);

  return (
    <div className={`container-page product-page ${productStyles.page}`}>
      <ProductStructuredData product={product} collection={collection} reviews={reviews} />
      <ProductExperience
        product={product}
        collectionSlug={collection.slug}
        collectionName={collection.name}
        recommendedProducts={recommendedProducts}
        reviews={reviews}
      />
    </div>
  );
}
