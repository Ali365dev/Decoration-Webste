import Image from "next/image";
import Link from "next/link";
import { SECTION_BUTTON, SECTION_HEADING } from "@/components/cms/section-styles";
import { RETURN_WINDOW_DAYS } from "@/lib/store-facts";

/** Swap for a photo of the workshop or a piece being made; that proves the point better than a finished one. */
const PHOTO = {
  src: "https://res.cloudinary.com/wleggyxw/image/upload/v1/dec-walls/products/csv/csv-product-29.jpg",
  alt: "Two framed calligraphy prints, Bismillah and Alhamdulillah, above a wooden console",
};

/**
 * Laid out like Big Wall Décor's workshop section: photo to the edge, text on a tinted half.
 * The owner makes the wall art and tables. Add places, years or methods only once the owner confirms them.
 */
export function MadeByUs() {
  return (
    <section aria-labelledby="made-by-us" className="grid bg-[#f7f5f2] md:min-h-[547px] md:grid-cols-2">
      <div className="relative aspect-[375/257] bg-canvas md:aspect-auto">
        <Image src={PHOTO.src} alt={PHOTO.alt} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col items-start justify-center px-4 py-12 md:px-[58px] md:py-[70px]">
        <h2 id="made-by-us" className={`max-w-[16ch] ${SECTION_HEADING}`}>Made by us, not just sold by us</h2>
        <div className="mt-5 grid max-w-[536px] gap-2.5 text-[16px] leading-[1.5] text-ink">
          <p>Our wall art and tables are made by us, here in Pakistan. You order from the people who make the piece, so questions about size or finish come straight to us.</p>
          <p>If a piece is not right for your room, you have {RETURN_WINDOW_DAYS} days to return it.</p>
        </div>
        <Link href="/collections/canvas-and-wall-art" className={`mt-8 ${SECTION_BUTTON}`}>Shop wall art</Link>
      </div>
    </section>
  );
}
