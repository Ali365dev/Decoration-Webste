import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SECTION_BUTTON, SECTION_HEADING } from "@/components/cms/section-styles";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

const CSV = "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** The first room is the large one; `place` is its spot in the mosaic, on a phone and then on a desktop. */
const ROOMS = [
  { name: "Living room", href: "/collections/home-decor-furniture", image: "/home/rooms/living-room-table.webp", position: "50% 60%", place: "col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto", sizes: "(min-width:768px) 50vw, 100vw" },
  { name: "Bedroom", href: "/collections/bedding", image: "/home/cat-1.jpg", position: "50% 75%", place: "col-span-2 aspect-[16/10] md:aspect-auto", sizes: "(min-width:768px) 50vw, 100vw" },
  { name: "Prayer area", href: "/collections/islamic-wall-art", image: "/home/rooms/prayer-area.webp", position: "50% 40%", place: "aspect-[4/5] md:aspect-auto", sizes: "(min-width:768px) 25vw, 50vw" },
  { name: "Hallway", href: "/collections/canvas-and-wall-art", image: "/home/banner-a1.jpg", position: "50% 45%", place: "aspect-[4/5] md:aspect-auto", sizes: "(min-width:768px) 25vw, 50vw" },
];

/** One large room beside three smaller ones. Photos have a white or grey background and show the pieces in their real colours. */
export function ShopBy() {
  return (
    <section aria-labelledby="shop-by-room" className="bg-paper px-4 py-14 md:px-10 md:py-16">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 id="shop-by-room" className={SECTION_HEADING}>Shop by room</h2>
        <p className="max-w-[38ch] text-[16px] leading-[1.5] text-ink">Wall art, tables and bedding, picked for the room you are working on.</p>
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-2.5 md:h-[620px] md:grid-cols-4 md:grid-rows-2">
        {ROOMS.map((room) => (
          <li key={room.name} className={room.place}>
            <Link href={room.href} className={`group relative block h-full overflow-hidden bg-[#e9e9e8] ${FOCUS}`}>
              <Image src={room.image} alt="" fill sizes={room.sizes} style={{ objectPosition: room.position }} className="object-cover" />
              <span className="absolute bottom-0 left-0 flex min-h-11 items-center gap-2.5 bg-white px-4 text-[16px] font-bold text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                {room.name}
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" className="max-md:hidden" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-8 text-center">
        <Link href="/search" className={`${SECTION_BUTTON} ${FOCUS}`}>View all products</Link>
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
