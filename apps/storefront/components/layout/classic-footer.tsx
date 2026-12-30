"use client";

import { useNewsletter } from "@/hooks/use-newsletter";
import type React from "react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { ArrowRight, ArrowUp } from "lucide-react";
import { SOCIAL_ICONS } from "@/components/layout/social-icons";
import type { StoreFooterProps } from "@/components/layout/store-footer";

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/** True from the md breakpoint up, where every footer section stays open. */
function useIsDesktop() {
  const [desktop, setDesktop] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return desktop;
}

const LINK =
  "bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat pb-0.5 text-[14px] text-[#f3efe9]/75 transition-[background-size,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[length:100%_1px] hover:text-[#f3efe9]";

/** A footer column: a collapsible section on phones, an open column on larger screens. */
function FooterSection({
  title,
  desktop,
  children,
}: {
  title: string;
  desktop: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const expanded = desktop || open;

  return (
    <div className="border-b border-white/10 md:border-0">
      <h3 className="text-[15px] font-medium text-[#f3efe9] md:mb-6 md:text-[12px] md:uppercase md:tracking-[0.12em] md:text-[#f3efe9]/90">
        {desktop ? (
          title
        ) : (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((v) => !v)}
            className="flex w-full items-center justify-between py-5 text-left"
          >
            {title}
            <span className="relative h-3.5 w-3.5 shrink-0" aria-hidden="true">
              <span className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-current" />
              <span
                className={`absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-current transition-transform duration-300 ${
                  open ? "scale-y-0" : "scale-y-100"
                }`}
              />
            </span>
          </button>
        )}
      </h3>
      <div
        id={id}
        inert={!expanded}
        className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:grid-rows-[1fr] ${
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="pb-6 md:pb-0">{children}</div>
        </div>
      </div>
    </div>
  );
}

function LinkList({ links }: { links: { label: string; href: string }[] }) {
  return (
    <ul className="space-y-3.5">
      {links.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={LINK}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The footer of the older, switchable design. */
export function ClassicFooter({ links, contact }: Omit<StoreFooterProps, "payments">) {
  const social = contact.social.flatMap((entry) => {
    const icon = SOCIAL_ICONS.find((i) => i.network === entry.network);
    return icon ? [{ ...icon, href: entry.href }] : [];
  });
  const { email, setEmail, status, error, submit } = useNewsletter("footer");
  const desktop = useIsDesktop();

  return (
    <footer className="bg-[#161412] text-[#f3efe9]">
      <div className="mx-auto grid max-w-[1400px] grid-cols-1 px-6 pb-4 pt-14 md:grid-cols-2 md:gap-x-10 md:gap-y-12 md:px-10 md:pb-14 md:pt-20 lg:grid-cols-[1.4fr_1.1fr_1fr_1.5fr] lg:gap-10 lg:px-16">
        {/* Brand and contact: always open */}
        <div className="border-b border-white/10 pb-10 md:border-0 md:pb-0">
          <Link href="/" aria-label="Dec Walls home" className="inline-block">
            <Image
              src="/home/logo.svg"
              alt="Dec Walls"
              width={170}
              height={46}
              className="h-auto w-[170px] brightness-0 invert"
            />
          </Link>
          <ul className="mt-7 space-y-3 text-[14px] leading-relaxed text-[#f3efe9]/75">
            {contact.address ? <li className="max-w-[300px]">{contact.address}</li> : null}
            {contact.email ? (
              <li>
                <a href={`mailto:${contact.email}`} className={LINK}>
                  {contact.email}
                </a>
              </li>
            ) : null}
            {contact.phone ? (
              <li>
                <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className={`${LINK} tabular-nums`}>
                  {contact.phone}
                </a>
              </li>
            ) : null}
          </ul>
          {social.length > 0 ? (
            <div className="mt-8 flex items-center gap-3">
              {social.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#f3efe9]/80 transition-colors duration-300 hover:border-[#f3efe9] hover:bg-[#f3efe9] hover:text-[#161412]"
                >
                  {s.svg}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <FooterSection title={links.customerService.title} desktop={desktop}>
          <LinkList links={links.customerService.links} />
        </FooterSection>

        <FooterSection title={links.information.title} desktop={desktop}>
          <LinkList links={links.information.links} />
        </FooterSection>

        <FooterSection title="Newsletter" desktop={desktop}>
          <p className="mb-5 max-w-[340px] text-[14px] leading-relaxed text-[#f3efe9]/75">
            New collections and members-only offers, a few times a month
          </p>
          {status === "done" ? (
            <p className="text-[14px] text-[#f3efe9]">Thanks, you are on the list</p>
          ) : (
            <form onSubmit={submit} className="flex max-w-[400px] items-center rounded-full border border-white/15 bg-white/[0.04] p-1 transition-colors focus-within:border-white/40">
              <label htmlFor="footer-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                suppressHydrationWarning
                className="h-10 min-w-0 flex-1 bg-transparent pl-4 text-[14px] text-[#f3efe9] placeholder:text-[#f3efe9]/60 outline-none"
              />
              <button
                type="submit"
                disabled={status === "sending"}
                aria-label="Subscribe"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3efe9] text-[#161412] transition-colors duration-300 hover:bg-[#c2410c] hover:text-white"
              >
                <ArrowRight size={16} strokeWidth={1.75} />
              </button>
            </form>
          )}
          {error ? <p role="alert" className="mt-3 text-[13px] text-[#ffc2a8]">{error}</p> : null}
        </FooterSection>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="footer-bottom mx-auto flex max-w-[1400px] flex-col items-center gap-5 px-6 py-7 md:flex-row md:justify-between md:px-10 md:py-6 lg:px-16">
          <p className="text-center text-[12px] text-[#f3efe9]/65">
            © {new Date().getFullYear()} Dec Walls. All rights reserved
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Payment methods">
            
            <span className="flex h-7 w-11 items-center justify-center rounded-[5px] bg-white">
              <svg viewBox="0 0 60 20" className="h-3 w-auto" aria-label="Visa">
                <text x="2" y="16" fill="#1a1f71" fontSize="17" fontWeight="700" fontFamily="Arial">VISA</text>
              </svg>
            </span>
            <span className="flex h-7 w-11 items-center justify-center rounded-[5px] bg-white">
              <svg viewBox="0 0 48 30" className="h-4 w-auto" aria-label="Mastercard">
                <circle cx="18" cy="15" r="12" fill="#EB001B" />
                <circle cx="30" cy="15" r="12" fill="#F79E1B" />
                <path d="M24 6.27a12 12 0 0 1 0 17.46A12 12 0 0 1 24 6.27z" fill="#FF5F00" />
              </svg>
            </span>
            <span className="flex h-7 w-11 items-center justify-center rounded-[5px] bg-[#1d7d3a]">
              <span className="text-center text-[7px] font-bold leading-[1.05] text-white">Easy<br />Paisa</span>
            </span>
              
          </div>

          <button
            type="button"
            onClick={scrollToTop}
            className="hidden items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-[#f3efe9]/75 transition-colors hover:text-[#f3efe9] md:inline-flex"
          >
            Back to top
            <ArrowUp size={14} strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </footer>
  );
}
