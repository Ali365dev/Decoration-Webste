import { MadeByUs } from "@/components/cms/made-by-us";
import { FramedWallArt } from "@/components/cms/framed-wall-art";
import { CustomerCare } from "@/components/cms/customer-care";
import { CustomCalligraphy, ShopBy } from "@/components/cms/shop-by";
import { CmsBlockRenderer } from "@/components/cms/cms-block-renderer";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, organizationJsonLd, webSiteJsonLd } from "@/lib/seo/metadata";
import { getPublishedPageBySlug, getSiteContact } from "@dec-walls/domain/cms";
import { NEW_WALL_ART_ID, newLandingBlocks } from "@/lib/landing-content";
import { isNewDesign } from "@/lib/landing-design";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Fragment } from "react";

// Product grids read the live catalogue; rebuild the page from it at most every 5 minutes.
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPublishedPageBySlug("home");
  if (!page) return {};
  return buildPageMetadata({
    title: page.seoTitle ?? page.title,
    description: page.seoDescription,
    path: "/",
  });
}

export default async function HomePage() {
  const [page, contact] = await Promise.all([getPublishedPageBySlug("home"), getSiteContact()]);
  if (!page) notFound();

  const blocks = isNewDesign ? newLandingBlocks(page.blocks) : page.blocks.slice().sort((a, b) => a.sortOrder - b.sortOrder);

  // After the product rows and before the closing video or reviews.
  const calligraphyBefore = blocks.findIndex((block) => block.type === "video_showcase" || block.type === "customer_reviews");

  // Below the first showcase, which holds the tables.
  const madeByUsAfter = blocks.findIndex((block) => block.type === "category_showcase");

  // Mid page, below the last showcase (bedding), so it is not next to another wall art section.
  const framedWallArtAfter = blocks.findLastIndex((block) => block.type === "category_showcase");

  return (
    <>
      <JsonLd data={organizationJsonLd(contact)} />
      <JsonLd data={webSiteJsonLd()} />
      {blocks.map((block, index) => (
        <Fragment key={block.id}>
          {isNewDesign && index === calligraphyBefore ? <CustomCalligraphy /> : null}
          <CmsBlockRenderer block={block} />
          {isNewDesign && block.id === NEW_WALL_ART_ID ? <ShopBy /> : null}
          {isNewDesign && index === madeByUsAfter ? <MadeByUs /> : null}
          {isNewDesign && index === framedWallArtAfter ? <FramedWallArt /> : null}
        </Fragment>
      ))}
      {isNewDesign && calligraphyBefore < 0 ? <CustomCalligraphy /> : null}
      {isNewDesign ? <CustomerCare contact={contact} /> : null}
    </>
  );
}
