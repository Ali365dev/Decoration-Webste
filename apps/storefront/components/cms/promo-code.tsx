"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import s from "./promo-banner.module.css";

/** The offer's discount code with a copy button. */
export function PromoCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = () => {
    navigator.clipboard?.writeText(code).then(() => {
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    }).catch(() => {});
  };

  return (
    <button type="button" className={s.code} onClick={copy} aria-label={copied ? `Code ${code} copied` : `Copy code ${code}`}>
      <span className={s.codeLabel}>Code</span>
      <span className={s.codeValue}>{code}</span>
      {copied ? <Check size={16} strokeWidth={1.5} aria-hidden="true" /> : <Copy size={16} strokeWidth={1.5} aria-hidden="true" />}
      <span className={s.srOnly} aria-live="polite">{copied ? "Copied" : ""}</span>
    </button>
  );
}
