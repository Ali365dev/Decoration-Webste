import { StoreFooter } from "@/components/layout/store-footer";
import { StickyHeader } from "@/components/layout/sticky-header";
import { ScrollToTop } from "@/components/motion/scroll-to-top";
import { NewsletterPopup } from "@/components/marketing/newsletter-popup";
import { WhatsAppFloat } from "@/components/marketing/whatsapp-float";
import {
  getFooterLinks,
  getMainNavigation,
  getSiteContact,
} from "@dec-walls/domain/cms";
import { cleanMenu } from "@/lib/collection-page";
import { isNewDesign } from "@/lib/landing-design";
import { loadPaymentNames } from "@/app/api/payments/_load-config";

// Header and footer content comes from the dashboard; saves refresh it at once, this is the safety net.
export const revalidate = 300;

export default async function StoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [nav, footer, contact, payments] = await Promise.all([
    getMainNavigation(),
    getFooterLinks(),
    getSiteContact(),
    loadPaymentNames(),
  ]);

  return (
    <>
      <StickyHeader navigation={isNewDesign ? cleanMenu(nav) : nav} />
      <main className="flex-1">{children}</main>
      <StoreFooter links={footer} contact={contact} payments={payments} />
      <ScrollToTop />
      <NewsletterPopup />
      <WhatsAppFloat />
    </>
  );
}
