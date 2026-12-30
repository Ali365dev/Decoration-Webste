import type { Metadata } from "next";
import { MapPin, Phone, Clock } from "lucide-react";
import { PageHero } from "@/components/pages/page-hero";
import { Reveal } from "@/components/motion/reveal";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { STORES } from "@/lib/site-content";

export const metadata: Metadata = buildPageMetadata({
  title: "Store locator",
  description: "Dec Walls is in Faisalabad, Pakistan. Find our phone number and opening hours.",
  path: "/pages/store-locator",
});

export default function StoreLocatorPage() {
  return (
    <>
      <PageHero
        eyebrow="Visit us"
        title="Find us in Faisalabad"
        intro="Please call us before you visit, and we will tell you how to find us."
        image="/home/banner-a6.jpg"
        imageAlt=""
      />

      <section className="bg-paper pb-20 md:pb-28">
        <div className="container-page">
          <div className="grid gap-6 sm:grid-cols-2">
            {STORES.map((store, index) => (
              <Reveal
                key={store.name}
                as="article"
                delayMs={(index % 2) * 80}
                className="rounded-[16px] border border-line-soft bg-paper p-7 transition-colors hover:border-line"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-[18px] font-medium text-ink">{store.name}</h2>
                </div>

                <ul className="mt-5 space-y-3 text-[14px] text-body">
                  <li className="flex gap-3">
                    <MapPin size={17} strokeWidth={1.5} className="mt-0.5 shrink-0 text-grey" />
                    <span className="leading-relaxed">{store.street ? `${store.street}, ${store.city}` : store.city}</span>
                  </li>
                  <li className="flex gap-3">
                    <Phone size={17} strokeWidth={1.5} className="mt-0.5 shrink-0 text-grey" />
                    <a
                      href={`tel:${store.phone.replace(/\s/g, "")}`}
                      className="transition-colors hover:text-[#c2410c]"
                    >
                      {store.phone}
                    </a>
                  </li>
                  <li className="flex gap-3">
                    <Clock size={17} strokeWidth={1.5} className="mt-0.5 shrink-0 text-grey" />
                    <span>{store.hours}</span>
                  </li>
                </ul>

                {store.street ? (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${store.name}, ${store.street}, ${store.city}`,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-6 inline-block border-b border-ink pb-px text-[12px] font-medium uppercase tracking-wide text-ink transition-colors hover:border-[#c2410c] hover:text-[#c2410c]"
                  >
                    Get directions
                  </a>
                ) : null}
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
