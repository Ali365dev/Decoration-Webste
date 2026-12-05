import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { formatPromoEnd, isPromoLive } from "@/lib/promo";
import { PromoCode } from "./promo-code";
import s from "./promo-banner.module.css";

export type PromoBannerData = {
  eyebrow?: string;
  headline: string;
  body?: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  code?: string;
  endsAt?: string;
  tone?: "light" | "dark";
  hidden?: boolean;
};

/** A wide image-and-text band for an offer, edited under Settings → Storefront → Home. Hides itself after its end date. */
export function PromoBanner({ data }: { data: PromoBannerData }) {
  if (!isPromoLive(data)) return null;
  const ends = data.endsAt ? formatPromoEnd(data.endsAt) : "";

  return (
    <section className={`${s.band} ${data.tone === "dark" ? s.dark : ""}`} aria-label={data.headline}>
      <div className={s.inner}>
        <div className={s.media}>
          <Image src={data.imageUrl} alt="" fill sizes="(max-width: 767px) 100vw, 50vw" className={s.image} />
        </div>
        <div className={s.copy}>
          {data.eyebrow ? <p className={s.eyebrow}>{data.eyebrow}</p> : null}
          <h2 className={s.headline}>{data.headline}</h2>
          {data.body ? <p className={s.body}>{data.body}</p> : null}
          {data.code || ends ? (
            <div className={s.meta}>
              {data.code ? <PromoCode code={data.code} /> : null}
              {ends ? <p className={s.ends}>{ends}</p> : null}
            </div>
          ) : null}
          <Link href={data.ctaHref} className={s.cta}>
            {data.ctaLabel}
            <ArrowRight size={16} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
