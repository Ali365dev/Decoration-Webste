import type { SectionData } from "@dec-walls/validation/cms";
import { Award, BadgeCheck, Banknote, MessageCircle, RotateCcw, ShieldCheck, Star, Truck, type LucideIcon } from "lucide-react";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

type Fact = { icon: LucideIcon; title: string; detail?: string; href?: string };
type Item = SectionData<"trust_badges">["items"][number];

const ICONS: Record<Item["icon"], LucideIcon> = {
  truck: Truck,
  "shield-check": ShieldCheck,
  award: Award,
  "badge-check": BadgeCheck,
  star: Star,
  banknote: Banknote,
  "rotate-ccw": RotateCcw,
  "message-circle": MessageCircle,
};

/** Short facts under the hero. The cash one shows only while cash on delivery is on, and the chat one opens WhatsApp. */
export function TrustStrip({ items, cashOnDelivery }: { items: Item[]; cashOnDelivery: boolean }) {
  const chat = whatsappLink(WHATSAPP_NUMBER, "Hello Dec Walls, I have a question.");
  const facts = items.flatMap<Fact>(({ icon, label, detail }) => {
    if (icon === "message-circle") return chat ? [{ icon: ICONS[icon], title: label, detail, href: chat }] : [];
    if (icon === "banknote" && !cashOnDelivery) return [{ icon: Truck, title: "Across Pakistan", detail }];
    return [{ icon: ICONS[icon], title: label, detail }];
  });

  return (
    <section aria-label="Delivery, payment and returns" className="border-b border-line-soft bg-paper">
      <ul className="mx-auto grid max-w-[1410px] grid-cols-2 gap-x-4 gap-y-6 px-6 py-7 md:gap-x-8 md:px-10 lg:grid-cols-4 lg:py-8">
        {facts.map(({ icon: Icon, title, detail, href }) => {
          const body = (
            <>
              <Icon size={22} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#c2410c]" aria-hidden="true" />
              <span>
                <span className="block text-[14px] font-semibold leading-snug text-ink">{title}</span>
                {detail ? <span className="mt-0.5 block text-[13px] leading-snug text-body">{detail}</span> : null}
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
