import { getCollectionProducts } from "@dec-walls/domain/catalog";
import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

const CSV = "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-";
const WALL_ART = "/collections/canvas-and-wall-art";

const ROOMS = [
  { name: "Living room", detail: "Nesting tables and side tables", href: "/collections/home-decor-furniture", image: `${CSV}01.jpg` },
  { name: "Bedroom", detail: "Bed sets, sheets and spreads", href: "/collections/bedding", image: "/home/p3.jpg" },
  { name: "Prayer area", detail: "Ayatul Kursi, Bismillah and more", href: "/collections/islamic-wall-art", image: `${CSV}22.jpg` },
];

const BUDGETS = [
  { label: "Under Rs 2,500", min: 0, max: 2499 },
  { label: "Rs 2,500 to 5,000", min: 2500, max: 5000 },
  { label: "Rs 5,000 to 10,000", min: 5001, max: 10000 },
  { label: "Over Rs 10,000", min: 10001, max: Infinity },
];

/** Three rooms, then wall art by price. Counts come from the live catalogue; empty price bands are left out. */
export async function ShopBy() {
  const wallArt = await getCollectionProducts("canvas-and-wall-art");
  const budgets = BUDGETS.map((band) => ({
    ...band,
    count: wallArt.filter(({ price }) => price.amount >= band.min && price.amount <= band.max).length,
    href: `${WALL_ART}?${[band.min ? `min=${band.min}` : "", Number.isFinite(band.max) ? `max=${band.max}` : ""].filter(Boolean).join("&")}`,
  })).filter((band) => band.count > 0);

  return (
    <section aria-labelledby="shop-by-room" className="bg-paper px-6 pb-16 pt-4 md:px-10 md:pb-24">
      <div className="mx-auto max-w-[1410px]">
        <h2 id="shop-by-room" className="text-[length:var(--page-title-size)] font-medium leading-[1.3] text-ink">Shop by room</h2>
        <ul className="mt-6 grid gap-x-5 gap-y-8 sm:grid-cols-3 md:mt-8">
          {ROOMS.map((room) => (
            <li key={room.name}>
              <Link href={room.href} className="group block">
                <span className="relative block aspect-[4/3] overflow-hidden bg-canvas sm:aspect-[4/5]">
                  <Image
                    src={room.image}
                    alt=""
                    fill
                    sizes="(min-width:640px) 33vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                </span>
                <span className="mt-4 flex items-center justify-between gap-4 text-[18px] font-medium text-ink">
                  {room.name}
                  <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
                </span>
                <span className="mt-1 block text-[14px] text-body">{room.detail}</span>
              </Link>
            </li>
          ))}
        </ul>

        {budgets.length ? (
          <div className="mt-14 md:mt-20">
            <h2 className="text-[length:var(--page-title-size)] font-medium leading-[1.3] text-ink">Wall art by budget</h2>
            <ul className="mt-5 border-t border-line-soft md:mt-6">
              {budgets.map((band) => (
                <li key={band.label} className="border-b border-line-soft">
                  <Link href={band.href} className="group flex min-h-[64px] items-center gap-4 py-4 text-[18px] text-ink transition-colors hover:text-[#c2410c] md:text-[22px]">
                    <span className="flex-1">{band.label}</span>
                    <span className="text-[14px] text-body">{band.count} {band.count === 1 ? "piece" : "pieces"}</span>
                    <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </section>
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
