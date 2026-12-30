import { CollectionView } from "@/components/collection/collection-view";
import { replacementCollection } from "@/lib/collection-redirects";
import { JsonLd } from "@/components/seo/json-ld";
import { getCollections } from "@/lib/product-page";
import { cachedCollectionProducts } from "@/lib/catalog-cache";
import { collectionBanner } from "@/lib/collection-page";
import { isNewDesign } from "@/lib/landing-design";
import { suitablePhotosFirst } from "@/lib/product-photo";
import { breadcrumbJsonLd, buildPageMetadata } from "@/lib/seo/metadata";
import { collectionDescription } from "@/lib/seo/text";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";

type Props = { params: Promise<{ slug: string }> };

// Prepared in advance, then served at once and refreshed in the background each minute.
export const revalidate = 60;
export async function generateStaticParams() {
  return (await getCollections()).map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const collections = await getCollections();
  const collection = collections.find((item) => item.slug === slug);
  if (!collection) return { title: "Collection not found" };
  return buildPageMetadata({
    title: collection.name,
    description: collectionDescription(collection),
    path: `/collections/${slug}`,
  });
}

export default async function CollectionPage({ params }: Props) {
  const { slug } = await params;
  const collections = await getCollections();
  const collection = collections.find((item) => item.slug === slug);
  if (!collection) {
    const replacement = replacementCollection(slug);
    if (replacement && collections.some((item) => item.slug === replacement)) permanentRedirect(`/collections/${replacement}`);
    notFound();
  }
  const found = await cachedCollectionProducts(slug);
  const products = isNewDesign ? suitablePhotosFirst(found) : found;
  const banner = isNewDesign ? collectionBanner(slug) : null;

  return (
    <div className="pb-20">
      <JsonLd data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: collection.name, path: `/collections/${slug}` }])} />
      <section
        className={`collection-banner ${isNewDesign && !banner ? "is-plain" : ""}`}
        aria-label={`${collection.name} collection`}
      >
        {banner ? (
          <Image src={banner.image} alt="" fill priority sizes="100vw" className="collection-banner-photo" style={{ objectPosition: banner.position }} />
        ) : null}
        <div className="collection-banner-content">
          <h1>{collection.name}</h1>
          <nav aria-label="Breadcrumb" className="collection-breadcrumb">
            <Link href="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{collection.name}</span>
          </nav>
        </div>
      </section>

      <section className="container-page collection-content" aria-label={`${collection.name} products`}>
        {collection.description ? (
          <p className="sr-only">{collection.description}</p>
        ) : null}
        <CollectionView
          key={slug}
          products={products}
          collectionSlug={slug}
        />
      </section>
    </div>
  );
}
