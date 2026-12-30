import { Banknote, MessageCircle, RotateCcw, Truck, type LucideIcon } from "lucide-react";
import { FREE_DELIVERY_THRESHOLD, formatRs } from "@/lib/money";
import { DELIVERY_TIME, RETURN_WINDOW_DAYS, WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

type Fact = { icon: LucideIcon; title: string; detail: string; href?: string };

/** What a shopper wants to know before browsing, from the same facts the product and checkout pages use. */
export function TrustStrip({ cashOnDelivery }: { cashOnDelivery: boolean }) {
  const chat = whatsappLink(WHATSAPP_NUMBER, "Hello Dec Walls, I have a question.");
  const facts: Fact[] = [
    { icon: Truck, title: "Free delivery", detail: `On orders over ${formatRs(FREE_DELIVERY_THRESHOLD)}` },
    cashOnDelivery
      ? { icon: Banknote, title: "Cash on delivery", detail: `Arrives in ${DELIVERY_TIME}` }
      : { icon: Truck, title: "Across Pakistan", detail: `Arrives in ${DELIVERY_TIME}` },
    { icon: RotateCcw, title: `${RETURN_WINDOW_DAYS}-day returns`, detail: "Easy returns and exchanges" },
    ...(chat ? [{ icon: MessageCircle, title: "Help on WhatsApp", detail: "Ask about sizes or orders", href: chat }] : []),
  ];

  return (
    <section aria-label="Delivery, payment and returns" className="border-b border-line-soft bg-paper">
      <ul className="mx-auto grid max-w-[1410px] grid-cols-2 gap-x-4 gap-y-6 px-6 py-7 md:gap-x-8 md:px-10 lg:grid-cols-4 lg:py-8">
        {facts.map(({ icon: Icon, title, detail, href }) => {
          const body = (
            <>
              <Icon size={22} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#c2410c]" aria-hidden="true" />
              <span>
                <span className="block text-[14px] font-semibold leading-snug text-ink">{title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-body">{detail}</span>
              </span>
            </>
          );
          return (
            <li key={title}>
              {href ? (
                <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-start gap-3 underline-offset-4 hover:underline">
                  {body}
                </a>
              ) : (
                <div className="flex items-start gap-3">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
