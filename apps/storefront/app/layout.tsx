import type { Metadata } from "next";
import { Great_Vibes, Montserrat, Playfair_Display } from "next/font/google";
import "./globals.css";
import { CartProvider } from "./cart-context";
import { siteUrl } from "@/lib/seo/site-url";
import { LANDING_DESIGN } from "@/lib/landing-design";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const script = Great_Vibes({
  variable: "--font-script",
  subsets: ["latin"],
  weight: "400",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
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
      className={`${montserrat.variable} ${script.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans text-ink">
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}
