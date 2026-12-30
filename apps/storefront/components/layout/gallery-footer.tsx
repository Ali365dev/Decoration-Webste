"use client";

import { useNewsletter } from "@/hooks/use-newsletter";
import Image from "next/image";
import Link from "next/link";
import { useId, useState } from "react";
import { ArrowUp, MessageCircle, Minus, Plus } from "lucide-react";
import { BrandLogo } from "@/components/layout/brand-logo";
import type { FooterLink, SiteContact, StoreFooterProps } from "@/components/layout/store-footer";
import { SOCIAL_ICONS } from "@/components/layout/social-icons";
import { COMPANY } from "@/lib/site-content";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";

/** The main collections, so shoppers who reach the end of a page can keep browsing. */
const SHOP_LINKS: FooterLink[] = [
  { label: "New In", href: "/collections/new-in" },
  { label: "Wall Art", href: "/collections/canvas-and-wall-art" },
  { label: "Home Decor", href: "/collections/home-decor" },
  { label: "Bedding & Linen", href: "/collections/bedding" },
  { label: "Baby & Nursery", href: "/collections/baby-and-nursery" },
];

const WALL_MESSAGE = "Hello Dec Walls, I would like help choosing a size. Here is a photo of my wall.";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink";
const LINK = `underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline ${FOCUS}`;
const COLUMNS = "md:grid-cols-2 md:gap-x-10 lg:grid-cols-[1fr_1fr_1fr_1.35fr] lg:gap-x-12";

/** False for a bare network address such as https://facebook.com, which is not the shop's own page. */
function isOwnPage(href: string) {
  try {
    return new URL(href).pathname.length > 1;
  } catch {
    return false;
  }
}

/** Links fold into a row that opens on phones, and stay open from the md breakpoint up. */
function LinkColumn({ title, links }: { title: string; links: FooterLink[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const Icon = open ? Minus : Plus;

  return (
    <div className="border-b border-ink/10 md:border-0">
      <h3 className="text-[15px] font-semibold text-ink">
        <span className="hidden md:block">{title}</span>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((value) => !value)}
          className={`flex h-14 w-full items-center justify-between text-left md:hidden ${FOCUS}`}
        >
          {title}
          <Icon size={18} strokeWidth={1.5} aria-hidden />
        </button>
      </h3>
      <ul id={id} className={`pb-4 md:mt-3 md:block md:pb-0 ${open ? "block" : "hidden"}`}>
        {links.map((item) => (
          <li key={item.href}>
            <Link href={item.href} className={`inline-block py-3 text-[14px] leading-5 md:py-1.5 ${LINK}`}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Newsletter() {
  const { email, setEmail, status, error, submit } = useNewsletter("footer");
  const id = useId();

  return (
    <div className="pt-8 md:pt-0">
      <h3 className="text-[15px] font-semibold text-ink">Newsletter</h3>
      <p className="mt-3 text-[14px] leading-5 md:mt-[18px]">New pieces and offers, a few times a month</p>
      {status === "done" ? (
        <p role="status" className="mt-5 text-[14px] font-medium text-ink">Thanks, you are on the list</p>
      ) : (
        <form onSubmit={submit} className="mt-5 max-w-[420px]">
          <label htmlFor={id} className="text-[13px] font-medium text-ink">Email address</label>
          <div className="mt-2 flex gap-2">
            <input
              id={id}
              type="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              aria-describedby={error ? `${id}-error` : undefined}
              suppressHydrationWarning
              className="h-12 min-w-0 flex-1 rounded-[5px] border border-ink/50 bg-white px-4 text-[16px] text-ink outline-none transition-colors duration-150 focus:border-ink focus:ring-1 focus:ring-ink md:text-[14px]"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className={`h-12 shrink-0 rounded-[5px] border border-ink px-5 text-[14px] font-medium text-ink transition-colors duration-150 hover:bg-ink hover:text-white disabled:opacity-60 ${FOCUS}`}
            >
              {status === "sending" ? "Signing up" : "Sign up"}
            </button>
          </div>
        </form>
      )}
      {error ? <p id={`${id}-error`} role="alert" className="mt-3 text-[13px] text-[#b42318]">{error}</p> : null}
    </div>
  );
}

/** A piece on the wall. The frame is drawn here; the print is the leaf from the Wall Art banner. */
function HungPrint() {
  return (
    <div className="w-[104px] self-start border-[4px] border-ink bg-white shadow-[0_1px_2px_rgba(66,48,24,0.3),6px_14px_24px_rgba(66,48,24,0.24)] md:row-span-2 md:w-[208px] md:border-[7px] lg:col-start-4">
      <Image src="/home/footer-leaf-print.webp" alt="" width={418} height={614} sizes="(min-width:768px) 208px, 104px" className="block h-auto w-full" />
    </div>
  );
}

function ContactLine({ contact }: { contact: SiteContact }) {
  const address = contact.address.trim().replace(/\.$/, "");
  return (
    <div className="mt-8 text-[14px] leading-5">
      <p className="flex flex-wrap gap-x-6">
        {contact.phone ? (
          <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className={`py-1.5 font-medium text-ink ${LINK}`}>{contact.phone}</a>
        ) : null}
        {contact.email ? (
          <a href={`mailto:${contact.email}`} className={`py-1.5 font-medium text-ink ${LINK}`}>{contact.email}</a>
        ) : null}
      </p>
      <p className="mt-1">{[COMPANY.hours.replace(" PKT", ""), address].filter(Boolean).join(" · ")}</p>
    </div>
  );
}

/** The end of every page, as a stretch of plaster wall: help choosing a size beside a hung print, then the links. */
export function GalleryFooter({ links, contact, payments }: StoreFooterProps) {
  const chat = whatsappLink(WHATSAPP_NUMBER, WALL_MESSAGE);
  const social = contact.social.flatMap((entry) => {
    const icon = SOCIAL_ICONS.find((item) => item.network === entry.network);
    return icon && isOwnPage(entry.href) ? [{ ...icon, href: entry.href }] : [];
  });
  const action = `mt-6 inline-flex h-12 items-center gap-2.5 rounded-[5px] bg-ink px-6 text-[14px] font-medium text-white transition-colors duration-150 hover:bg-[#2b2926] ${FOCUS}`;

  return (
    <footer className="bg-[#ebe4da] text-[#57534e]">
      <div className="mx-auto max-w-[1490px] px-6 md:px-10">
        <section aria-labelledby="footer-help" className={`grid grid-cols-[1fr_auto] gap-x-6 pb-12 pt-14 md:pb-16 md:pt-16 ${COLUMNS} md:grid-rows-[auto_1fr]`}>
          <div className="lg:col-span-3 lg:pt-4">
            <h2 id="footer-help" className="text-balance text-[clamp(28px,3.3vw,42px)] font-bold leading-[1.1] tracking-[-0.02em] text-ink md:max-w-[12ch]">
              Not sure what fits your wall?
            </h2>
            <p className="mt-4 max-w-[38ch] text-balance text-[16px] leading-6">Send us a photo and we will help you choose a size</p>
          </div>
          <HungPrint />
          <div className="col-span-2 md:col-span-1 lg:col-span-3">
            {chat ? (
              <a href={chat} target="_blank" rel="noopener noreferrer" className={action}>
                <MessageCircle size={18} strokeWidth={1.5} aria-hidden />
                Send a photo on WhatsApp
              </a>
            ) : (
              <Link href="/pages/contact" className={action}>Contact us</Link>
            )}
            <ContactLine contact={contact} />
          </div>
        </section>

        <div className={`grid border-t border-ink/10 pb-12 md:gap-y-12 md:pb-16 md:pt-12 ${COLUMNS}`}>
          <LinkColumn title="Shop" links={SHOP_LINKS} />
          <LinkColumn title={links.customerService.title} links={links.customerService.links} />
          <LinkColumn title={links.information.title} links={links.information.links} />
          <Newsletter />
        </div>
      </div>

      <div className="border-t border-ink/10">
        <div className="footer-bottom mx-auto flex max-w-[1490px] flex-wrap items-center gap-x-8 gap-y-4 px-6 py-6 text-[13px] md:px-10">
          <Link href="/" aria-label="Dec Walls home" className={FOCUS}>
            <BrandLogo className="text-[22px] text-ink" />
          </Link>
          <p>© {new Date().getFullYear()} Dec Walls</p>
          {payments.length > 0 ? <p>Payment: {payments.join(", ")}</p> : null}
          <div className="flex items-center gap-6 md:ml-auto">
            {social.map((item) => (
              <a key={item.network} href={item.href} target="_blank" rel="noopener noreferrer" aria-label={item.label} className={`-m-3 p-3 text-ink ${FOCUS}`}>
                {item.svg}
              </a>
            ))}
            <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className={`footer-top hidden items-center gap-2 py-1.5 md:inline-flex ${LINK}`}>
              Back to top
              <ArrowUp size={16} strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
