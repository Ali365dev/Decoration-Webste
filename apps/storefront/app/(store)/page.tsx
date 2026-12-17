import { CmsBlockRenderer } from "@/components/cms/cms-block-renderer";
import { JsonLd } from "@/components/seo/json-ld";
import { buildPageMetadata, organizationJsonLd, webSiteJsonLd } from "@/lib/seo/metadata";
import { getPublishedPageBySlug, getSiteContact } from "@dec-walls/domain/cms";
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

  return (
    <>
      <JsonLd data={organizationJsonLd(contact)} />
      <JsonLd data={webSiteJsonLd()} />
      {page.blocks
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((block) => (
          <CmsBlockRenderer key={block.id} block={block} />
        ))}
    </>
  );
}
