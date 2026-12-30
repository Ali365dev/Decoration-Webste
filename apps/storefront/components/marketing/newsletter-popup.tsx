"use client";

import Image from "next/image";
import { X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useNewsletter } from "@/hooks/use-newsletter";
import { isNewDesign } from "@/lib/landing-design";
import styles from "./newsletter-popup.module.css";

// One key holds the visitor's answer: when the popup should next be allowed to open.
const STORAGE_KEY = "dw:newsletter-popup";
const DISMISS_DAYS = 30;
const SUBSCRIBED_DAYS = 365;
const OPEN_DELAY_MS = 15_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function suppressedUntil(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const until = raw ? Number(JSON.parse(raw).until) : 0;
    return Number.isFinite(until) ? until : 0;
  } catch {
    return 0;
  }
}

function suppressFor(days: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ until: Date.now() + days * DAY_MS }));
  } catch {
    // Private mode or storage full: the popup may show again next visit, which is acceptable.
  }
}

/** Another modal (cart drawer, mobile menu, search) is open, so wait rather than stack on top of it. */
function anotherModalOpen(dialog: HTMLDialogElement | null) {
  return Array.from(document.querySelectorAll('[aria-modal="true"], dialog[open]')).some((el) => el !== dialog);
}

/**
 * Newsletter signup that opens once, after a delay or when the pointer leaves the top of the window.
 * Rendered only by the (store) layout, so cart, checkout and account pages never show it.
 */
export function NewsletterPopup() {
  // The new design never interrupts the landing page; the wait starts once a visitor opens another page.
  const paused = usePathname() === "/" && isNewDesign;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { email, setEmail, status, error, submit } = useNewsletter("popup");
  const titleId = useId();
  const descId = useId();
  const inputId = useId();

  useEffect(() => {
    if (paused || suppressedUntil() > Date.now()) return;
    let fired = false;
    let retry: number | undefined;

    const trigger = () => {
      if (fired) return;
      if (anotherModalOpen(dialogRef.current)) {
        window.clearTimeout(retry);
        retry = window.setTimeout(trigger, 5_000);
        return;
      }
      fired = true;
      cleanup();
      // Counting it as seen the moment it opens keeps it to once per visitor even if they reload.
      suppressFor(DISMISS_DAYS);
      setOpen(true);
    };

    const onMouseOut = (event: MouseEvent) => {
      if (!event.relatedTarget && event.clientY <= 0) trigger();
    };

    const timer = window.setTimeout(trigger, OPEN_DELAY_MS);
    // Exit intent only means something with a mouse; phones get the timer alone.
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (finePointer) document.addEventListener("mouseout", onMouseOut);

    function cleanup() {
      window.clearTimeout(timer);
      document.removeEventListener("mouseout", onMouseOut);
    }
    return () => {
      cleanup();
      window.clearTimeout(retry);
    };
  }, [paused]);

  // showModal() makes the rest of the page inert, keeps Tab inside the dialog and closes on Escape.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      document.documentElement.style.overflow = "hidden";
      // With a mouse, start in the field. On touch screens leave focus on Close so the keyboard stays down.
      if (window.matchMedia("(pointer: fine)").matches) inputRef.current?.focus();
    }
    if (!open && dialog.open) dialog.close();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    if (status !== "done") return;
    suppressFor(SUBSCRIBED_DAYS);
    // The form is gone, so move focus to the button that replaced it.
    doneRef.current?.focus();
  }, [status]);

  const close = useCallback(() => setOpen(false), []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={close}
      onClick={(event) => {
        // A click on the backdrop lands on the dialog element itself.
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className={styles.panel}>
        <div className={styles.media} aria-hidden>
          <Image src="/home/hero-decor.jpg" alt="" fill sizes="320px" className={styles.image} />
        </div>

        <div className={styles.copy}>
          <button type="button" className={styles.close} onClick={close} aria-label="Close newsletter signup">
            <X size={18} strokeWidth={1.8} aria-hidden />
          </button>

          {status === "done" ? (
            <>
              <p className={styles.eyebrow}>You are on the list</p>
              <h2 id={titleId} className={styles.headline}>
                Thank you for joining us
              </h2>
              <p id={descId} className={styles.body}>
                Look out for new collections and members-only offers in your inbox.
              </p>
              <button type="button" className={styles.cta} onClick={close} ref={doneRef}>
                Continue shopping
              </button>
            </>
          ) : (
            <>
              <p className={styles.eyebrow}>The Dec Walls letter</p>
              <h2 id={titleId} className={styles.headline}>
                First look at new arrivals
              </h2>
              <p id={descId} className={styles.body}>
                Join our list for new collections, styling ideas and offers before anyone else. No spam, unsubscribe
                any time.
              </p>

              <form className={styles.form} onSubmit={submit}>
                <label className={styles.label} htmlFor={inputId}>
                  Email address
                </label>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  className={styles.input}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? `${inputId}-error` : undefined}
                />
                <button type="submit" className={styles.cta} disabled={status === "sending"}>
                  {status === "sending" ? "Subscribing…" : "Subscribe"}
                </button>
                {error ? (
                  <p id={`${inputId}-error`} role="alert" className={styles.error}>
                    {error}
                  </p>
                ) : null}
              </form>

              <button type="button" className={styles.decline} onClick={close}>
                No thanks
              </button>
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
