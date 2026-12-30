import type { Metadata } from "next";
import { DM_Sans, Great_Vibes } from "next/font/google";
import "./globals.css";
import { CartProvider } from "./cart-context";
import { siteUrl } from "@/lib/seo/site-url";
import { LANDING_DESIGN } from "@/lib/landing-design";

// Text and headings. A variable font: one file covers every weight.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const script = Great_Vibes({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: "Dec Walls",
    template: "%s | Dec Walls",
  },
  description: "Wall art, home decor and home textiles, delivered across Pakistan.",
  robots: { "max-image-preview": "large" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-design={LANDING_DESIGN}
      className={`${dmSans.variable} ${script.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans text-ink">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
