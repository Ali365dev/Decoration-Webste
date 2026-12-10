import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Banknote, Frame, Gem, House, RotateCcw, ShieldCheck, Star, Truck, type LucideIcon } from "lucide-react";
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
  layout?: "split" | "scene";
  accent?: string;
  features?: { icon: FeatureIcon; label: string }[];
};

type FeatureIcon = "gem" | "home" | "truck" | "banknote" | "shield-check" | "rotate-ccw" | "frame" | "star";

const FEATURE_ICONS: Record<FeatureIcon, LucideIcon> = {
  gem: Gem,
  home: House,
  truck: Truck,
  banknote: Banknote,
  "shield-check": ShieldCheck,
  "rotate-ccw": RotateCcw,
  frame: Frame,
  star: Star,
};

/** A wide image-and-text band for an offer, edited under Settings → Storefront → Home. Hides itself after its end date. */
export function PromoBanner({ data }: { data: PromoBannerData }) {
  if (!isPromoLive(data)) return null;
  const ends = data.endsAt ? formatPromoEnd(data.endsAt) : "";
  if (data.layout === "scene") return <SceneBanner data={data} ends={ends} />;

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

/**
 * Scene layout: a wide room photo on the left, the offer on a warm panel whose left edge curves into the
 * photo. Headline in Montserrat, a second line in script, up to three short points and one button.
 * Below 1024px the photo sits on top and the panel runs full width under it.
 */
function SceneBanner({ data, ends }: { data: PromoBannerData; ends: string }) {
  const features = (data.features ?? []).slice(0, 3);

  return (
    <section className={`${s.sceneBand} ${data.tone === "dark" ? s.sceneDark : ""}`} aria-label={data.accent ? `${data.headline} ${data.accent}` : data.headline}>
      <div className={s.scene}>
        <div className={s.sceneMedia}>
          <Image src={data.imageUrl} alt="" fill sizes="(max-width: 1023px) 100vw, 64vw" className={s.sceneImage} />
        </div>

        <svg className={s.sceneCurve} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <path className={s.scenePanelFill} d="M30 0 C 14 24, 8 46, 13 66 C 17 82, 24 93, 31 100 L100 100 L100 0 Z" />
          <path className={s.sceneSwoosh} d="M100 62 C 92 74, 86 88, 80 100 L100 100 Z" />
        </svg>

        <div className={s.sceneCopy}>
          {data.eyebrow ? <p className={s.sceneEyebrow}>{data.eyebrow}</p> : null}
          <h2 className={s.sceneHeadline}>
            {data.headline}
            {data.accent ? (
              <span className={s.sceneAccent}>
                {data.accent}
                <svg className={s.sceneUnderline} viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M3 9 C 80 3, 200 1, 297 7" />
                </svg>
              </span>
            ) : null}
          </h2>
          {data.body ? <p className={s.sceneBody}>{data.body}</p> : null}

          {features.length ? (
            <ul className={s.sceneFeatures}>
              {features.map((f) => {
                const Icon = FEATURE_ICONS[f.icon] ?? Star;
                return (
                  <li key={f.label} className={s.sceneFeature}>
                    <Icon size={26} strokeWidth={1.25} aria-hidden="true" />
                    <span>{f.label}</span>
                  </li>
                );
              })}
            </ul>
          ) : null}

          {data.code || ends ? (
            <div className={s.sceneMeta}>
              {data.code ? <PromoCode code={data.code} /> : null}
              {ends ? <p className={s.ends}>{ends}</p> : null}
            </div>
          ) : null}

          <Link href={data.ctaHref} className={s.sceneCta}>
            {data.ctaLabel}
            <ArrowRight size={18} strokeWidth={1.5} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
