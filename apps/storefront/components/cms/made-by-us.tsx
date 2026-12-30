import Image from "next/image";
import Link from "next/link";
import { RETURN_WINDOW_DAYS, WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

/** Swap for a photo of the workshop or a piece being made; that proves the point better than a finished one. */
const PHOTO = {
  src: "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-29.jpg",
  alt: "Two framed calligraphy prints, Bismillah and Alhamdulillah, above a wooden console",
};

/** The owner makes the wall art and tables. Add places, years or methods only once the owner confirms them. */
export function MadeByUs() {
  const chat = whatsappLink(WHATSAPP_NUMBER, "Hello Dec Walls, I have a question about how a piece is made.");
  const points = [
    { title: "Straight from the maker", text: "You order from the people who make the piece." },
    { title: "Ask before you order", text: "Questions about size or finish go to us, not to a reseller." },
    { title: `${RETURN_WINDOW_DAYS}-day returns`, text: "If a piece is not right for your room, talk to us." },
  ];

  return (
    <section aria-labelledby="made-by-us" className="bg-paper px-6 py-16 md:px-10 md:py-24">
      <div className="mx-auto grid max-w-[1410px] items-center gap-10 md:grid-cols-2 md:gap-16">
        <div className="md:order-2">
          <div className="relative aspect-[4/3] overflow-hidden bg-canvas md:aspect-square">
            <Image src={PHOTO.src} alt={PHOTO.alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
        <div>
          <h2 id="made-by-us" className="max-w-[15ch] text-[clamp(32px,4.4vw,60px)] font-semibold leading-[1.08] tracking-[-0.025em] text-ink">
            Made by us, not just sold by us.
          </h2>
          <p className="mt-5 max-w-[44ch] text-[16px] leading-[1.7] text-body">
            Our wall art and tables are made by us, here in Pakistan.
          </p>
          <dl className="mt-8 border-t border-line-soft">
            {points.map((point) => (
              <div key={point.title} className="border-b border-line-soft py-4">
                <dt className="text-[16px] font-medium text-ink">{point.title}</dt>
                <dd className="mt-1 text-[15px] leading-[1.6] text-body">{point.text}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/collections/canvas-and-wall-art" className="inline-flex min-h-[52px] items-center rounded-pill bg-ink px-8 text-[15px] font-medium text-white transition-colors hover:bg-[#c2410c]">
              Shop wall art
            </Link>
            {chat ? (
              <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center text-[15px] font-medium text-ink underline underline-offset-4 hover:text-[#c2410c]">
                Ask the maker
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
