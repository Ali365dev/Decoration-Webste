import { ProductExperience } from "@/components/product/product-experience";
import { ProductStructuredData } from "@/components/seo/product-json-ld";
import { getCollections, getVisibleProduct, homeCollection } from "@/lib/product-page";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { productDescription } from "@/lib/seo/text";
import { getCollectionProducts, getProductReviews } from "@dec-walls/domain/catalog";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import productStyles from "@/components/product/product-detail.module.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getVisibleProduct(slug);
  if (!product) return { title: "Product not found" };
  return buildPageMetadata({
    title: product.name,
    description: productDescription(product),
    path: `/products/${product.slug}`,
    imageUrl: product.primaryImageUrl,
  });
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = await getVisibleProduct(slug);
  if (!product) notFound();
  const [recommendedProducts, reviews, collections] = await Promise.all([
    getCollectionProducts("new-in"),
    getProductReviews(product.id),
    getCollections(),
  ]);
  const collection = homeCollection(product, collections);

  return (
    <div className={`container-page product-page ${productStyles.page}`}>
      <ProductStructuredData product={product} collection={collection} reviews={reviews} />
      <ProductExperience
        product={product}
        collectionSlug={collection?.slug}
        collectionName={collection?.name}
        recommendedProducts={recommendedProducts}
        reviews={reviews}
      />
    </div>
  );
}
