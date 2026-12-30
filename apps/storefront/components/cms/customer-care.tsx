import type { SiteContact } from "@dec-walls/domain/cms";
import { Banknote, CircleHelp, Mail, MessageCircle, Phone, Truck, Undo2, PackageSearch, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { loadPublicPaymentConfig } from "@/app/api/payments/_load-config";
import { SECTION_HEADING } from "@/components/cms/section-styles";
import { FREE_DELIVERY_THRESHOLD, formatRs } from "@/lib/money";
import { COMPANY } from "@/lib/site-content";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS, WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

type Tile = { icon: LucideIcon; title: string; text: string; href: string; action: string };

/** Laid out like IKEA's customer service tiles: four things to do, then the ways to reach a person. */
export async function CustomerCare({ contact }: { contact: SiteContact }) {
  const cashOnDelivery = (await loadPublicPaymentConfig()).cod.enabled === true;
  const chat = whatsappLink(WHATSAPP_NUMBER, "Hello Dec Walls, I need help with ");
  const hours = COMPANY.hours.replace(" PKT", "");

  const tasks: Tile[] = [
    { icon: PackageSearch, title: "Track your order", text: "Enter your order number to see where your parcel is.", href: "/pages/track-order", action: "Track order" },
    { icon: Truck, title: "Delivery", text: `${DELIVERY_TIME} across Pakistan. Free on orders over ${formatRs(FREE_DELIVERY_THRESHOLD).replace(" ", "\u00a0")}.`, href: "/pages/faqs", action: "Read more" },
    { icon: Undo2, title: "Return products", text: `Return or exchange unused items within ${RETURN_WINDOW_DAYS} days of delivery.`, href: "/pages/returns", action: "Read more" },
    cashOnDelivery
      ? { icon: Banknote, title: "Cash on delivery", text: "Pay the courier when it arrives, in most of the country.", href: "/pages/faqs", action: "Read more" }
      : { icon: CircleHelp, title: "Common questions", text: "Answers about sizes, payment and care.", href: "/pages/faqs", action: "Read more" },
  ];
  const people: Tile[] = [
    ...(chat ? [{ icon: MessageCircle, title: "WhatsApp", text: "Send a photo of your wall and we will help you choose a size.", href: chat, action: "Start a chat" }] : []),
    ...(contact.phone ? [{ icon: Phone, title: "Call us", text: `We answer ${hours}.`, href: `tel:${contact.phone.replace(/[^\d+]/g, "")}`, action: contact.phone }] : []),
    ...(contact.email ? [{ icon: Mail, title: "Email us", text: "Best for order changes and anything with attachments.", href: `mailto:${contact.email}`, action: contact.email }] : []),
  ];

  return (
    <section aria-labelledby="customer-care" className="bg-paper px-4 py-14 md:px-12 md:py-16">
      <div className="mx-auto max-w-[1410px]">
        <h2 id="customer-care" className={SECTION_HEADING}>Customer care</h2>
        <ul className="mt-8 grid grid-cols-2 gap-px lg:grid-cols-4">{tasks.map((tile) => <CareTile key={tile.title} {...tile} />)}</ul>
        {people.length ? (
          <ul className="mt-px grid gap-px md:auto-cols-fr md:grid-flow-col">{people.map((tile) => <CareTile key={tile.title} {...tile} />)}</ul>
        ) : null}
      </div>
    </section>
  );
}

function CareTile({ icon: Icon, title, text, href, action }: Tile) {
  const external = href.startsWith("http");
  const link = "mt-1 inline-flex min-h-[44px] items-center break-all text-[14px] text-ink underline underline-offset-4 transition-colors hover:text-[#c2410c]";
  return (
    <li className="flex flex-col items-center bg-[#f7f5f2] px-3 pb-4 pt-6 sm:px-8 sm:pb-5 sm:pt-8 text-center">
      <Icon size={24} strokeWidth={1.75} aria-hidden="true" className="text-ink" />
      <h3 className="mt-2 text-[16px] font-bold leading-[1.5] text-ink">{title}</h3>
      <p className="mt-1 max-w-[42ch] text-[14px] leading-[1.57] text-body">{text}</p>
      {href.startsWith("/") ? (
        <Link href={href} aria-label={action === "Read more" ? `Read more about ${title.toLowerCase()}` : undefined} className={link}>{action}</Link>
      ) : (
        <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className={link}>{action}</a>
      )}
    </li>
  );
}
