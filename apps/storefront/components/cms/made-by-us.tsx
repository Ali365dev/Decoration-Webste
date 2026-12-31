import type { SectionData } from "@dec-walls/validation/cms";
import Image from "next/image";
import Link from "next/link";
import { SECTION_BUTTON, SECTION_HEADING } from "@/components/cms/section-styles";

/** Laid out like Big Wall Décor's workshop section: photo to the edge, text on a tinted half. */
export function MadeByUs({ heading, text, image, imageAlt, ctaLabel, ctaHref }: SectionData<"made_by_us">) {
  return (
    <section aria-labelledby="made-by-us" className="grid bg-[#f7f5f2] md:min-h-[547px] md:grid-cols-2">
      <div className="relative aspect-[375/257] bg-canvas md:aspect-auto">
        <Image src={image} alt={imageAlt ?? ""} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-col items-start justify-center px-4 py-12 md:px-[58px] md:py-[70px]">
        <h2 id="made-by-us" className={`max-w-[16ch] ${SECTION_HEADING}`}>{heading}</h2>
        <div className="mt-5 grid max-w-[536px] gap-2.5 text-[16px] leading-[1.5] text-ink">
          {text.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
        </div>
        {ctaLabel ? <Link href={ctaHref} className={`mt-8 ${SECTION_BUTTON}`}>{ctaLabel}</Link> : null}
      </div>
    </section>
  );
}
