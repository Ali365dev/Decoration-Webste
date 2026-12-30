import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo/metadata";
import { ProductCard } from "@/components/product/product-card";
import { cachedCatalog } from "@/lib/catalog-cache";

type Props = { searchParams: Promise<{ q?: string }> };

// Every typed query is its own address, so results stay out of the index; product links are still followed.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : "Search", robots: NO_INDEX };
}

export default async function SearchPage({ searchParams }: Props) {
  const { q = "" } = await searchParams;
  const wanted = q.toLowerCase();
  const results = (await cachedCatalog()).filter((product) => product.name.toLowerCase().includes(wanted)).slice(0, 100);

  return (
    <section className="container-page py-16">
      <h1
        className="mb-8 text-ink"
        style={{
          fontSize: "var(--page-title-size)",
          fontWeight: "var(--heading-font-weight)",
        }}
      >
        {q ? `Search: ${q}` : "Search"}
      </h1>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {results.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
