/**
 * Which design the store shows: the landing page, menu photos, product cards, collection and product pages.
 *
 * To go back to the earlier design, change DEFAULT_DESIGN to "classic", or set
 * NEXT_PUBLIC_LANDING_DESIGN=classic where the site is hosted and redeploy.
 * The dashboard content is never changed by either design.
 */
type LandingDesign = "new" | "classic";

const DEFAULT_DESIGN: LandingDesign = "new";

const chosen = process.env.NEXT_PUBLIC_LANDING_DESIGN;

export const LANDING_DESIGN: LandingDesign = chosen === "classic" || chosen === "new" ? chosen : DEFAULT_DESIGN;

export const isNewDesign = LANDING_DESIGN === "new";
