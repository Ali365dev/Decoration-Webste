import { getCollectionProducts } from "@dec-walls/domain/catalog";
import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ProductDto } from "@dec-walls/types";
import { formatRs } from "@/lib/money";
import { hasSuitablePhoto } from "@/lib/product-photo";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

const CSV = "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-";
const WALL_ART = "/collections/canvas-and-wall-art";
const TITLE = "text-[length:var(--page-title-size)] font-medium leading-[1.3] text-ink";

/** The first room is shown large. Each photo is one of the collection's own pieces or beds. */
const ROOMS = [
  { name: "Living room", detail: "Nesting tables and side tables", slug: "home-decor-furniture", image: `${CSV}01.jpg`, position: "center 60%" },
  { name: "Bedroom", detail: "Bed sets, sheets and spreads", slug: "bedding", image: "/home/p3.jpg", position: "center 70%" },
  { name: "Prayer area", detail: "Calligraphy for a quiet corner", slug: "islamic-wall-art", image: `${CSV}30.jpg`, position: "center 32%" },
];

const BUDGETS = [
  { label: "Under Rs 2,500", min: 0, max: 2499 },
  { label: "Rs 2,500 to 5,000", min: 2500, max: 5000 },
  { label: "Over Rs 5,000", min: 5001, max: Infinity },
];

const PIECES_SHOWN = 3;

/** "34 pieces from Rs 799", or an empty string when there is nothing to count. */
function piecesFrom(products: ProductDto[]): string {
  if (!products.length) return "";
  const lowest = Math.min(...products.map(({ price }) => price.amount));
  return products.length === 1 ? `1 piece at ${formatRs(lowest)}` : `${products.length} pieces from ${formatRs(lowest)}`;
}

/** One large room beside two smaller ones, then wall art by price. Counts, prices and pieces come from the live catalogue. */
export async function ShopBy() {
  const [wallArt, ...roomProducts] = await Promise.all([
    getCollectionProducts("canvas-and-wall-art"),
    ...ROOMS.map((room) => getCollectionProducts(room.slug)),
  ]);
  const budgets = BUDGETS.map((band) => {
    const products = wallArt.filter(({ price }) => price.amount >= band.min && price.amount <= band.max);
    const query = [band.min ? `min=${band.min}` : "", Number.isFinite(band.max) ? `max=${band.max}` : ""].filter(Boolean).join("&");
    return {
      label: band.label,
      summary: piecesFrom(products),
      photos: products.filter(hasSuitablePhoto).slice(0, PIECES_SHOWN).map((product) => ({ id: product.id, src: product.primaryImageUrl ?? "" })),
      href: `${WALL_ART}?${query}`,
    };
  }).filter((band) => band.summary);

  return (
    <>
      <section aria-labelledby="shop-by-room" className="bg-paper px-6 pb-16 pt-4 md:px-10 md:pb-24">
        <div className="mx-auto max-w-[1410px]">
          <h2 id="shop-by-room" className={TITLE}>Shop by room</h2>
          <ul className="mt-6 grid gap-x-5 gap-y-8 md:mt-8 md:grid-cols-[7fr_5fr] md:grid-rows-2">
            {ROOMS.map((room, index) => (
              <li key={room.slug} className={index === 0 ? "md:row-span-2" : undefined}>
                <Link href={`/collections/${room.slug}`} className="group flex h-full flex-col">
                  <span className={`relative block overflow-hidden bg-canvas ${index === 0 ? "aspect-square md:aspect-auto md:flex-1" : "aspect-[3/2]"}`}>
                    <Image
                      src={room.image}
                      alt=""
                      fill
                      sizes={index === 0 ? "(min-width:768px) 58vw, 100vw" : "(min-width:768px) 42vw, 100vw"}
                      style={{ objectPosition: room.position }}
                      className="object-cover"
                    />
                  </span>
                  <span className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="whitespace-nowrap text-[20px] font-medium leading-[1.3] text-ink transition-colors group-hover:text-[#c2410c]">{room.name}</span>
                    <span className="shrink-0 text-[14px] tabular-nums text-body">{piecesFrom(roomProducts[index])}</span>
                  </span>
                  <span className="mt-1 text-[15px] leading-[1.5] text-body">{room.detail}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {budgets.length ? (
        <section aria-labelledby="wall-art-by-budget" className="bg-[#f3efe9] px-6 py-16 md:px-10 md:py-24">
          <div className="mx-auto max-w-[1410px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
              <h2 id="wall-art-by-budget" className={TITLE}>Wall art by budget</h2>
              <Link href={WALL_ART} className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-ink underline underline-offset-4 transition-colors hover:text-[#c2410c]">
                See all {wallArt.length} pieces
              </Link>
            </div>
            <ul className="mt-6 md:mt-8">
              {budgets.map((band) => (
                <li key={band.label} className="border-t border-ink/15">
                  <Link href={band.href} className="group grid gap-5 py-6 md:grid-cols-[5fr_7fr] md:items-center md:gap-10 md:py-8">
                    <span>
                      <span className="flex items-center justify-between gap-4 text-[28px] font-medium leading-[1.2] tracking-[-0.01em] tabular-nums text-ink transition-colors group-hover:text-[#c2410c] md:justify-start md:text-[22px] lg:text-[36px]">
                        {band.label}
                        <ArrowRight size={24} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
                      </span>
                      <span className="mt-2 block text-[15px] tabular-nums text-body">{band.summary}</span>
                    </span>
                    {band.photos.length ? (
                      <span className="grid grid-cols-3 gap-2 md:gap-4">
                        {band.photos.map((photo) => (
                          <span key={photo.id} className="relative block aspect-square overflow-hidden bg-canvas">
                            <Image src={photo.src} alt="" fill sizes="(min-width:768px) 19vw, 31vw" className="object-cover" />
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}

/** Personal names and verses are agreed in a chat, so nothing here promises a price or a date. */
export function CustomCalligraphy() {
  const chat = whatsappLink(WHATSAPP_NUMBER, "Hello Dec Walls, I would like a custom name or calligraphy piece. The words are: ");
  if (!chat) return null;
  return (
    <section aria-labelledby="custom-calligraphy" className="bg-[#f3efe9]">
      <div className="mx-auto grid max-w-[1410px] items-center gap-8 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-[4/3] md:aspect-[5/4]">
          <Image src={`${CSV}21.jpg`} alt="Round black and gold calligraphy above a console table" fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-6 pb-12 md:px-0 md:py-12 md:pr-10">
          <h2 id="custom-calligraphy" className="text-[length:var(--page-title-size)] font-medium leading-[1.3] text-ink">Your name or verse, made for your wall</h2>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.7] text-body">
            Send us the words, the size and the finish you like. We agree the design, price and delivery date with you before you order.
          </p>
          <a href={chat} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex min-h-[52px] items-center gap-3 rounded-pill bg-ink px-8 text-[15px] font-medium text-white transition-colors hover:bg-[#c2410c]">
            <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
            Start on WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
