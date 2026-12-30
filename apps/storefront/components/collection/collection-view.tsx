"use client";

import { Reveal } from "@/components/motion/reveal";
import { isNewDesign } from "@/lib/landing-design";
import { formatRs } from "@/lib/money";
import { coloursOf, materialsOf } from "@/lib/product-facts";
import { ProductCard } from "@/components/product/product-card";
import type { ProductDto } from "@dec-walls/types";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Filter, X } from "lucide-react";
import { Suspense, useCallback, useMemo, useState } from "react";
import { PriceFromAddress } from "@/components/collection/price-from-address";

type CollectionViewProps = {
  products: ProductDto[];
  collectionSlug: string;
};

/** The other choices need sales and date records the list does not have, so they changed nothing. */
const WORKING_SORTS: [SortMode, string][] = [
  ["featured", "Featured"],
  ["price-asc", "Price, low to high"],
  ["price-desc", "Price, high to low"],
  ["name-asc", "Alphabetically, A-Z"],
  ["name-desc", "Alphabetically, Z-A"],
];

/** Filters shown when at least two different values exist. */
const FACETS = [
  { key: "material", label: "Material", valuesOf: materialsOf },
  { key: "colour", label: "Colour", valuesOf: coloursOf },
] as const;

type SortMode = "featured" | "relevant" | "best-selling" | "name-asc" | "name-desc" | "price-asc" | "price-desc" | "date-asc" | "date-desc";

function GridModeIcon({ columns }: { columns: 2 | 3 | 4 }) {
  const columnCount = columns === 4 ? 4 : columns;
  const rowCount = columns === 2 ? 2 : 3;
  const spacing = columns === 4 ? 4.5 : columns === 3 ? 5.5 : 7;
  const width = 22;
  const height = 17;
  const startX = (width - (columnCount - 1) * spacing) / 2;
  const startY = (height - (rowCount - 1) * spacing) / 2;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="currentColor" aria-hidden="true">
      {Array.from({ length: rowCount }, (_, row) =>
        Array.from({ length: columnCount }, (_, column) => (
          <circle key={`${row}-${column}`} cx={startX + column * spacing} cy={startY + row * spacing} r="1.65" />
        )),
      )}
    </svg>
  );
}

function ListModeIcon() {
  return (
    <svg width="22" height="17" viewBox="0 0 22 17" fill="none" aria-hidden="true">
      {[3, 8.5, 14].map((y) => <circle key={y} cx="2.5" cy={y} r="1.5" fill="currentColor" />)}
      {[3, 8.5, 14].map((y) => <path key={y} d={`M8 ${y}H21`} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />)}
    </svg>
  );
}

function categoryFor(product: ProductDto) {
  if (product.categorySlug) {
    return product.categorySlug
      .split("-")
      .map((word) => word[0]?.toUpperCase() + word.slice(1))
      .join(" ");
  }
  const name = product.name.toLowerCase();
  if (name.includes("towel")) return "Bath";
  if (name.includes("linen")) return "Dining";
  if (name.includes("bed") || name.includes("quilt")) return "Bedding";
  return "Living";
}

export function CollectionView({ products, collectionSlug }: CollectionViewProps) {
  const [sort, setSort] = useState<SortMode>(isNewDesign ? "featured" : "date-desc");
  const [columns, setColumns] = useState<2 | 3 | 4 | "list">(3);
  const [filterOpen, setFilterOpen] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  // The slider ends at the dearest product here, rounded up, so its whole length is useful.
  const priceLimit = isNewDesign
    ? Math.max(1000, Math.ceil(Math.max(0, ...products.map((product) => product.price.amount)) / 1000) * 1000)
    : 69900;
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(priceLimit);
  const [selectedFacets, setSelectedFacets] = useState<Record<string, string[]>>({});
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);

  // A price link starts the filters again instead of keeping the last ones.
  const startFromPrices = useCallback(
    (min: number | null, max: number | null) => {
      setMinPrice(Math.min(min ?? 0, priceLimit));
      setMaxPrice(Math.min(max ?? priceLimit, priceLimit));
      setSelectedCategories([]);
      setSelectedFacets({});
      setInStockOnly(false);
    },
    [priceLimit],
  );

  const categories = useMemo(
    () => Array.from(new Set(products.map(categoryFor))).sort(),
    [products],
  );

  const facets = useMemo(
    () =>
      isNewDesign
        ? FACETS.map(({ key, label, valuesOf }) => {
            const counts = new Map<string, number>();
            for (const product of products) for (const value of valuesOf(product)) counts.set(value, (counts.get(value) ?? 0) + 1);
            return { key, label, options: [...counts].sort((a, b) => b[1] - a[1]) };
          }).filter((facet) => facet.options.length > 1)
        : [],
    [products],
  );
  const facetCount = Object.values(selectedFacets).reduce((sum, values) => sum + values.length, 0);

  const visibleProducts = useMemo(() => {
    const result = products.filter((product) => {
      const matchesPrice = product.price.amount >= minPrice && product.price.amount <= maxPrice;
      const matchesCategory = selectedCategories.length === 0 || selectedCategories.includes(categoryFor(product));
      const matchesFacets = FACETS.every(({ key, valuesOf }) => {
        const picked = selectedFacets[key] ?? [];
        return picked.length === 0 || valuesOf(product).some((value) => picked.includes(value));
      });
      return matchesPrice && matchesCategory && matchesFacets && (!inStockOnly || product.status === "published");
    });
    if (sort === "price-asc") result.sort((a, b) => a.price.amount - b.price.amount);
    if (sort === "price-desc") result.sort((a, b) => b.price.amount - a.price.amount);
    if (sort === "name-asc") result.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "name-desc") result.sort((a, b) => b.name.localeCompare(a.name));
    return result;
  }, [inStockOnly, maxPrice, minPrice, products, selectedCategories, selectedFacets, sort]);

  const resultText = isNewDesign
    ? `${visibleProducts.length} ${visibleProducts.length === 1 ? "product" : "products"}`
    : `There are ${visibleProducts.length} results in total`;

  const filters = (
    <>
      <div className="collection-filter-heading">
        <h2>Filter</h2>
        <button className="collection-filter-close" type="button" aria-label="Close filters" onClick={() => setMobileFilterOpen(false)}><X size={18} /></button>
      </div>
      {!isNewDesign || categories.length > 1 ? (
      <fieldset className="collection-filter-group">
        <legend>Category</legend>
        {categories.map((category) => (
          <label key={category} className="collection-filter-option">
            <input
              type="checkbox"
              checked={selectedCategories.includes(category)}
              onChange={(event) => setSelectedCategories((current) => event.target.checked ? [...current, category] : current.filter((item) => item !== category))}
            />
            <span>{category}</span>
            <small>{products.filter((product) => categoryFor(product) === category).length}</small>
          </label>
        ))}
      </fieldset>
      ) : null}
      {facets.map((facet) => (
        <fieldset key={facet.key} className="collection-filter-group">
          <legend>{facet.label}</legend>
          {facet.options.map(([value, count]) => (
            <label key={value} className="collection-filter-option">
              <input
                type="checkbox"
                checked={selectedFacets[facet.key]?.includes(value) ?? false}
                onChange={(event) =>
                  setSelectedFacets((current) => {
                    const picked = current[facet.key] ?? [];
                    return { ...current, [facet.key]: event.target.checked ? [...picked, value] : picked.filter((item) => item !== value) };
                  })
                }
              />
              <span>{value}</span>
              <small>{count}</small>
            </label>
          ))}
        </fieldset>
      ))}
      {/* Every listed product can be ordered, so this filter had nothing to do. */}
      {isNewDesign ? null : (
      <fieldset className="collection-filter-group">
        <legend>Availability</legend>
        <label className="collection-filter-option">
          <input type="checkbox" checked={inStockOnly} onChange={(event) => setInStockOnly(event.target.checked)} />
          <span>In stock</span><small>{products.length}</small>
        </label>
        <label className="collection-filter-option filter-disabled">
          <input type="checkbox" disabled /><span>Out of stock</span><small>0</small>
        </label>
      </fieldset>
      )}
      <fieldset className="collection-filter-group">
        <legend>Price</legend>
        <div className="filter-price-inputs">
          <label>Rs.<input type="number" min="0" max={maxPrice} value={minPrice} onChange={(event) => setMinPrice(Math.min(maxPrice, Math.max(0, Number(event.target.value))))} aria-label="Minimum price" /></label>
          <span>to</span>
          <label>Rs.<input type="number" min={minPrice} max={priceLimit} value={maxPrice} onChange={(event) => setMaxPrice(Math.max(minPrice, Math.min(priceLimit, Number(event.target.value))))} aria-label="Maximum price" /></label>
        </div>
        <div className="collection-price-range" aria-label="Price range slider">
          <input type="range" min="0" max={priceLimit} value={minPrice} aria-label="Minimum price slider" onChange={(event) => setMinPrice(Math.min(Number(event.target.value), maxPrice))} />
          <input type="range" min="0" max={priceLimit} value={maxPrice} aria-label="Maximum price slider" onChange={(event) => setMaxPrice(Math.max(Number(event.target.value), minPrice))} />
        </div>
        <p className="filter-price-note">{formatRs(minPrice)} – {formatRs(maxPrice)}</p>
      </fieldset>
      <button type="button" className="collection-clear-filters" onClick={() => { setSelectedCategories([]); setSelectedFacets({}); setInStockOnly(false); setMinPrice(0); setMaxPrice(priceLimit); }}>Clear all filters</button>
    </>
  );

  return (
    <>
      <Suspense fallback={null}>
        <PriceFromAddress onPrices={startFromPrices} />
      </Suspense>
      <div className="collection-toolbar">
        <button
          type="button"
          className="collection-filter-button"
          aria-expanded={mobileFilterOpen || filterOpen}
          onClick={() => {
            // Phones and tablets filter in a drawer so the grid keeps the full width.
            if (window.matchMedia("(max-width: 1023px)").matches) setMobileFilterOpen(true);
            else setFilterOpen((open) => !open);
          }}
        >
          <Filter size={14} strokeWidth={2} /> Filter
          {(selectedCategories.length || facetCount || inStockOnly || minPrice > 0 || maxPrice < priceLimit) ? <span className="filter-count">{selectedCategories.length + facetCount + Number(inStockOnly) + Number(minPrice > 0 || maxPrice < priceLimit)}</span> : null}
        </button>

        <p className="collection-result-count">{resultText}</p>

        <div className="flex min-w-0 items-center gap-3 sm:gap-5">
          <div className="collection-view-modes" aria-label="Product layout">
            {([2, 3, 4] as const).map((count) => {
              return <button key={count} type="button" aria-label={`${count} columns`} aria-pressed={columns === count} className={`collection-column-button ${columns === count ? "is-selected" : ""}`} onClick={() => setColumns(count)}><GridModeIcon columns={count} /></button>;
            })}
            <button type="button" aria-label="List view" aria-pressed={columns === "list"} className={`collection-column-button collection-list-button ${columns === "list" ? "is-selected" : ""}`} onClick={() => setColumns("list")}><ListModeIcon /></button>
          </div>
          <label className="collection-sort-control">
            <span>Sort by:</span>
            <span className="relative">
              <select value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
                {isNewDesign ? WORKING_SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>) : (
                  <>
                    <option value="featured">Featured</option><option value="relevant">Most relevant</option><option value="best-selling">Best selling</option><option value="name-asc">Alphabetically, A-Z</option><option value="name-desc">Alphabetically, Z-A</option><option value="price-asc">Price, low to high</option><option value="price-desc">Price, high to low</option><option value="date-asc">Date, old to new</option><option value="date-desc">Date, new to old</option>
                  </>
                )}
              </select>
              <ChevronDown size={14} className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2" />
            </span>
          </label>
        </div>
      </div>

      <div className={`collection-layout ${filterOpen ? "sidebar-open" : "sidebar-closed"}`}>
        {filterOpen ? <aside className="collection-sidebar">{filters}</aside> : null}
        <div className="collection-results">
          <p className="mb-4 text-[12px] text-[#6f6a64] md:hidden">{resultText}</p>
          {visibleProducts.length ? (
            <motion.div layout className={`collection-grid ${columns === "list" ? "list-mode" : `cols-${columns}`}`}>
              <AnimatePresence initial={false} mode="popLayout">
                {visibleProducts.map((product, index) => (
                  <motion.div key={product.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ layout: { duration: 0.45, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.3 }, y: { duration: 0.4 } }} className="min-w-0">
                    <Reveal as="article" className="collection-product-reveal" delayMs={Math.min(index % 8, 7) * 45}>
                      <ProductCard product={product} listView={columns === "list"} href={`/collections/${collectionSlug}/products/${product.slug}`} />
                    </Reveal>
                  </motion.div>
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <p className="py-20 text-center text-sm text-[#6f6a64]">No products match your selected filters.</p>
          )}
        </div>
      </div>

      <AnimatePresence>
        {mobileFilterOpen ? (
          <>
            <motion.button className="filter-drawer-backdrop" aria-label="Close filters" onClick={() => setMobileFilterOpen(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.aside className="filter-drawer" aria-label="Product filters" initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>{filters}</motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
