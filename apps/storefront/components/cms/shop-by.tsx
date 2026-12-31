import { ArrowRight, MessageCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { SECTION_BUTTON, SECTION_HEADING } from "@/components/cms/section-styles";
import type { SectionData } from "@dec-walls/validation/cms";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

/** The first room is the large one. Each place is its spot in the mosaic, on a phone and then on a desktop. */
const PLACES = [
  { place: "col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto", sizes: "(min-width:768px) 50vw, 100vw" },
  { place: "col-span-2 aspect-[16/10] md:aspect-auto", sizes: "(min-width:768px) 50vw, 100vw" },
  { place: "aspect-[4/5] md:aspect-auto", sizes: "(min-width:768px) 25vw, 50vw" },
  { place: "aspect-[4/5] md:aspect-auto", sizes: "(min-width:768px) 25vw, 50vw" },
];

/** Which part of these photos to keep in view when they are cropped. Others are centred. */
const PHOTO_POSITION: Record<string, string> = {
  "/home/rooms/living-room-table.webp": "50% 60%",
  "/home/cat-1.jpg": "50% 75%",
  "/home/rooms/prayer-area.webp": "50% 40%",
  "/home/banner-a1.jpg": "50% 45%",
};

/** One large room beside three smaller ones. */
export function ShopBy({ heading, text, rooms, ctaLabel, ctaHref }: SectionData<"shop_by_room">) {
  return (
    <section aria-labelledby="shop-by-room" className="bg-paper px-4 py-14 md:px-10 md:py-16">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <h2 id="shop-by-room" className={SECTION_HEADING}>{heading}</h2>
        {text ? <p className="max-w-[38ch] text-[16px] leading-[1.5] text-ink">{text}</p> : null}
      </div>
      <ul className="mt-8 grid grid-cols-2 gap-2.5 md:h-[620px] md:grid-cols-4 md:grid-rows-2">
        {rooms.map((room, index) => (
          <li key={index} className={PLACES[index]?.place}>
            <Link href={room.href} className={`group relative block h-full overflow-hidden bg-[#e9e9e8] ${FOCUS}`}>
              <Image src={room.image} alt="" fill sizes={PLACES[index]?.sizes} style={{ objectPosition: PHOTO_POSITION[room.image] }} className="object-cover" />
              <span className="absolute bottom-0 left-0 flex min-h-11 items-center gap-2.5 bg-white px-4 text-[16px] font-bold text-ink transition-colors group-hover:bg-ink group-hover:text-white">
                {room.label}
                <ArrowRight size={18} strokeWidth={1.75} aria-hidden="true" className="max-md:hidden" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {ctaLabel ? (
        <div className="mt-8 text-center">
          <Link href={ctaHref} className={`${SECTION_BUTTON} ${FOCUS}`}>{ctaLabel}</Link>
        </div>
      ) : null}
    </section>
  );
}

/** A photo beside an invitation to order a personal piece in a WhatsApp chat. */
export function CustomCalligraphy({ heading, text, image, imageAlt, ctaLabel, message }: SectionData<"custom_piece">) {
  const chat = whatsappLink(WHATSAPP_NUMBER, `${message} `);
  if (!chat) return null;
  return (
    <section aria-labelledby="custom-calligraphy" className="bg-[#f3efe9]">
      <div className="mx-auto grid max-w-[1410px] items-center gap-8 md:grid-cols-2 md:gap-16">
        <div className="relative aspect-[4/3] md:aspect-[5/4]">
          <Image src={image} alt={imageAlt ?? ""} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className="px-6 pb-12 md:px-0 md:py-12 md:pr-10">
          <h2 id="custom-calligraphy" className="text-[length:var(--page-title-size)] font-medium leading-[1.3] text-ink">{heading}</h2>
          <p className="mt-4 max-w-[46ch] text-[16px] leading-[1.7] text-body">
            {text}
          </p>
          <a href={chat} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex min-h-[52px] items-center gap-3 rounded-pill bg-ink px-8 text-[15px] font-medium text-white transition-colors hover:bg-[#c2410c]">
            <MessageCircle size={18} strokeWidth={1.5} aria-hidden="true" />
            {ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}
