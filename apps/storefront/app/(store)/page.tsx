import { CmsBlockRenderer } from "@/components/cms/cms-block-renderer";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, organizationJsonLd, webSiteJsonLd } from "@/lib/seo/metadata";
import { getPublishedPageBySlug, getSiteContact } from "@dec-walls/domain/cms";
import { isArranged } from "@dec-walls/domain/cms/load";
import { newLandingBlocks } from "@/lib/landing-content";
import { isNewDesign } from "@/lib/landing-design";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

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

  // The earlier design leaves out the sections that belong to the new one.
  const blocks = isNewDesign
    ? newLandingBlocks(page)
    : page.blocks.filter((block) => !isArranged([block])).sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <JsonLd data={organizationJsonLd(contact)} />
      <JsonLd data={webSiteJsonLd()} />
      {blocks.map((block) => (
        <CmsBlockRenderer key={block.id} block={block} />
      ))}
    </>
  );
}
