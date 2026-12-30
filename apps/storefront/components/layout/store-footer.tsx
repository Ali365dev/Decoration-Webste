import { ClassicFooter } from "@/components/layout/classic-footer";
import { GalleryFooter } from "@/components/layout/gallery-footer";
import { isNewDesign } from "@/lib/landing-design";

export type FooterLink = { label: string; href: string };
type FooterColumn = { title: string; links: FooterLink[] };
export type SocialNetwork = "facebook" | "instagram" | "youtube";
export type SiteContact = { address: string; email: string; phone: string; social: { network: SocialNetwork; href: string }[] };

export type StoreFooterProps = {
  links: { information: FooterColumn; customerService: FooterColumn };
  contact: SiteContact;
  /** Names of the payment methods checkout really offers. */
  payments: string[];
};

export function StoreFooter({ links, contact, payments }: StoreFooterProps) {
  return isNewDesign ? <GalleryFooter links={links} contact={contact} payments={payments} /> : <ClassicFooter links={links} contact={contact} />;
}
