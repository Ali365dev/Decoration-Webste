"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WHATSAPP_NUMBER, whatsappLink } from "@/lib/store-facts";
import styles from "./whatsapp-float.module.css";

const GREETING = "Hello Dec Walls, I have a question.";

/** Product pages carry their own "Ask on WhatsApp" button and, on phones, a fixed buy bar, so the float stays off them. */
function isProductPage(pathname: string) {
  return pathname.startsWith("/products/") || /^\/collections\/[^/]+\/products\//.test(pathname);
}

function WhatsAppMark() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden focusable="false">
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91S17.5 2 12.04 2Zm0 18.15a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24s8.24 3.7 8.24 8.24-3.7 8.24-8.24 8.24Zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.17-.25.25-.42.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.87.85-.87 2.07s.89 2.4 1.01 2.57c.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z"
      />
    </svg>
  );
}

/** A chat button fixed to the corner of every store page, with the page the visitor is on written into the message. */
export function WhatsAppFloat() {
  const pathname = usePathname();
  const [href, setHref] = useState(() => whatsappLink(WHATSAPP_NUMBER, GREETING));

  // The page title is only known in the browser, after the route has rendered.
  useEffect(() => {
    const id = window.setTimeout(() => {
      const page = document.title.split("|")[0].trim();
      const message = pathname === "/" ? GREETING : `${GREETING} I'm looking at ${page}: ${window.location.href}`;
      setHref(whatsappLink(WHATSAPP_NUMBER, message));
    }, 0);
    return () => window.clearTimeout(id);
  }, [pathname]);

  if (!href || isProductPage(pathname)) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.float}
      data-whatsapp-float=""
      aria-label="Chat with us on WhatsApp (opens WhatsApp)"
    >
      <WhatsAppMark />
      <span className={styles.label} aria-hidden>
        Chat with us
      </span>
    </a>
  );
}
