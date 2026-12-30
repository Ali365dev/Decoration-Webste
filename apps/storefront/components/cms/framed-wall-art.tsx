import { resolveProductGridBlock } from "@dec-walls/domain/cms";
import { FramedWallArtView } from "@/components/cms/framed-wall-art-view";
import { featuredProducts } from "@/lib/landing-content";
import { formatRs } from "@/lib/money";

const COLLECTION = "canvas-and-wall-art";
const PIECES = 4;

/**
 * Pieces shown first, by their product photo, each with a 3:4 picture of the artwork alone that fills the frame.
 * A piece that leaves the shop is replaced by the next in the collection, shown with its product photo.
 */
const ARTWORK = [
  { photo: "csv-product-22.", art: "/home/wall-art/verse-panel.webp" },
  { photo: "csv-product-27.", art: "/home/wall-art/kaaba-arch.webp" },
  { photo: "csv-product-24.", art: "/home/wall-art/zulfiqar-carving.webp" },
  { photo: "csv-product-21.", art: "/home/wall-art/durood-panel.webp" },
];

/** Home page section for wall art only: one framed piece at a time, which changes as the page scrolls, or with the thumbnails on a phone. */
export async function FramedWallArt() {
  const products = featuredProducts(await resolveProductGridBlock(COLLECTION));
  const chosen = ARTWORK.flatMap(({ photo }) => products.find((product) => product.primaryImageUrl?.includes(photo)) ?? []);
  const pieces = [...new Set([...chosen, ...products])].slice(0, PIECES);
  if (pieces.length < 2) return null;

  return (
    <FramedWallArtView
      collectionHref={`/collections/${COLLECTION}`}
      pieces={pieces.map((product) => ({
        id: product.id,
        name: product.name,
        href: `/products/${product.slug}`,
        image: ARTWORK.find(({ photo }) => product.primaryImageUrl?.includes(photo))?.art ?? product.primaryImageUrl ?? "",
        price: formatRs(product.price.amount, product.price.currency),
      }))}
    />
  );
}
