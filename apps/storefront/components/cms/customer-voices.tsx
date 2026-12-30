import { getCollectionProducts, getStoreReviews, type StoreReviewDto } from "@dec-walls/domain/catalog";
import { BadgeCheck, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ScrollRow } from "@/components/cms/scroll-row";
import { SECTION_HEADING } from "@/components/cms/section-styles";
import { featuredProducts } from "@/lib/landing-content";
import { isBorrowedPhoto } from "@/lib/product-photo";

type SavedReview = { name: string; location?: string; rating: number; quote: string };

const LOADED = 8;
/** Notes that fit beside each other on a desktop. */
const IN_VIEW = 3;

/**
 * White notes on the plaster wall: the customer's words first, their piece underneath.
 * Until the first review is approved, the same notes invite one instead.
 */
export async function CustomerVoices({ heading, saved }: { heading: string; saved: SavedReview[] }) {
  const store = await getStoreReviews(LOADED).catch((error) => {
    console.error("[home] reading reviews failed", error);
    return { reviews: [], average: 0, count: 0 };
  });

  const reviews = store.reviews.length
    ? store.reviews.map((review) => (
        <Note key={review.id} photo={photoOf(review.product)} href={review.product ? `/products/${review.product.slug}#reviews` : undefined} piece={review.product?.name}>
          <Stars rating={review.rating} size={20} />
          <Words>{review.body ?? ""}</Words>
          <Name verified={review.verifiedPurchase}>{review.customerName}</Name>
        </Note>
      ))
    : saved.slice(0, LOADED).map((review, index) => (
        <Note key={index}>
          <Stars rating={review.rating} size={20} />
          <Words>{review.quote}</Words>
          <Name>{[review.name, review.location].filter(Boolean).join(", ")}</Name>
        </Note>
      ));
  const notes = reviews.length ? reviews : await firstReviewNotes();

  return (
    <section aria-labelledby="customer-voices" className="bg-[#ebe4da] py-14 md:py-16">
      <div className="mx-auto mb-8 flex max-w-[980px] flex-col gap-3 px-4 md:flex-row md:items-end md:justify-between lg:px-0">
        <h2 id="customer-voices" className={`max-w-[14ch] ${SECTION_HEADING}`}>{heading}</h2>
        {store.count ? (
          <p className="flex items-center gap-2 text-[16px] text-ink"><Stars rating={store.average} size={16} /> {store.average.toFixed(1)} ({store.count})</p>
        ) : reviews.length ? null : (
          <p className="max-w-[34ch] text-[16px] leading-[1.5] text-ink">No reviews yet. Bought one of our pieces? Yours can be the first.</p>
        )}
      </div>
      <ScrollRow label={heading} arrows={notes.length > IN_VIEW}>{notes}</ScrollRow>
    </section>
  );
}

/** Four pieces of different kinds, each a shortcut to that piece's review form. */
async function firstReviewNotes() {
  const [wallArt = [], furniture = [], bedding = []] = (
    await Promise.all(["canvas-and-wall-art", "home-decor-furniture", "bedding"].map((slug) => getCollectionProducts(slug)))
  ).map(featuredProducts);
  return [wallArt[0], furniture[0], bedding[0], furniture[1]].flatMap((product) =>
    product ? [
      <Note key={product.id} photo={product.primaryImageUrl} href={`/products/${product.slug}#reviews`} piece={product.name}>
        <Stars rating={0} size={20} />
        <p className="mt-4 text-[20px] font-medium leading-[1.35] text-ink">How does it look at home?</p>
        <p className="mb-10 mt-3 text-[15px] font-bold text-ink underline underline-offset-4 group-hover:text-[#c2410c]">Write a review</p>
      </Note>,
    ] : [],
  );
}

function Note({ photo, href, piece, children }: { photo?: string | null; href?: string; piece?: string; children: ReactNode }) {
  const body = (
    <>
      {children}
      {piece ? (
        <div className="mt-auto flex items-center gap-3 border-t border-line-soft pt-4">
          {photo ? (
            <span className="relative block size-14 shrink-0 bg-canvas">
              <Image src={photo} alt="" fill sizes="56px" className="object-cover" />
            </span>
          ) : null}
          <p className="line-clamp-2 text-[14px] leading-[1.4] text-body">{piece}</p>
        </div>
      ) : null}
    </>
  );
  const shape = "group flex w-full flex-col bg-white p-6";
  return (
    <li className="flex w-[80%] shrink-0 snap-center sm:w-[313px]">
      {href ? <Link href={href} className={`${shape} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink`}>{body}</Link> : <div className={shape}>{body}</div>}
    </li>
  );
}

function Words({ children }: { children: ReactNode }) {
  return <blockquote className="mt-4 line-clamp-6 text-[18px] leading-[1.5] text-ink">{children}</blockquote>;
}

function Name({ verified = false, children }: { verified?: boolean; children: ReactNode }) {
  return (
    <p className="mb-6 mt-4 flex items-center gap-1.5 text-[15px] font-bold text-ink">
      {children}
      {verified ? <BadgeCheck size={18} fill="#111" stroke="#fff" role="img" aria-label="Verified purchase" /> : null}
    </p>
  );
}

/** The piece's own photo, or null when there is none fit to show. */
function photoOf(product: StoreReviewDto["product"]) {
  return product?.imageUrl && !isBorrowedPhoto(product.imageUrl) ? product.imageUrl : null;
}

function Stars({ rating, size }: { rating: number; size: number }) {
  return (
    <span role="img" aria-label={rating ? `${rating.toFixed(1).replace(/\.0$/, "")} out of 5 stars` : "Not rated yet"} className="flex gap-0.5 text-[#c2410c]">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} strokeWidth={1.5} fill={star <= Math.round(rating) ? "currentColor" : "none"} aria-hidden="true" />
      ))}
    </span>
  );
}
