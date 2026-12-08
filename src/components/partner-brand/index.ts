/**
 * Partner Design System. Familjen utgår från PartnerBrandHeroCompact (originalet, src/components/partner/)
 * och delar färgvariabler, toppstreck, logotypplatta, applikationstaggar och källrader med den.
 */
export * from "./types";
export * from "./brandVars";
export { default as PartnerBrandCard } from "./PartnerBrandCard";
export { default as PartnerBrandCompare, type PartnerBrandCompareColumn, type PartnerBrandCompareRow } from "./PartnerBrandCompare";
export { partnerBrandNewsletterHtml, type PartnerBrandNewsletterOptions } from "./partnerBrandNewsletter";
