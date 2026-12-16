/**
 * Redaktionellt bildbibliotek (Editorial Image System v1).
 * Varje kategori har en eller flera färdiga standardbilder: `src` (16:9, WebP) för sajten och
 * `og` (1200 × 630, JPG) för social delning. Logotyp, orange markör och ämnesetikett ligger i
 * själva bildfilen, så delningsbilden aldrig beror på sidans CSS.
 * Ny kategori eller fler bilder per kategori: lägg till här, urvalslogiken ändras inte.
 */
import d from "@/assets/editorial/editorial-default.webp.asset.json";
import dOg from "@/assets/editorial/editorial-default-og.jpg.asset.json";
import ai from "@/assets/editorial/editorial-ai-v2.webp.asset.json";
import aiOg from "@/assets/editorial/editorial-ai-v2-og.jpg.asset.json";
import bc from "@/assets/editorial/editorial-bc-v2.webp.asset.json";
import bcOg from "@/assets/editorial/editorial-bc-v2-og.jpg.asset.json";
import erp from "@/assets/editorial/editorial-erp.webp.asset.json";
import erpOg from "@/assets/editorial/editorial-erp-og.jpg.asset.json";
import crm from "@/assets/editorial/editorial-crm-v2.webp.asset.json";
import crmOg from "@/assets/editorial/editorial-crm-v2-og.jpg.asset.json";
import finance from "@/assets/editorial/editorial-finance-v2.webp.asset.json";
import financeOg from "@/assets/editorial/editorial-finance-v2-og.jpg.asset.json";
import scm from "@/assets/editorial/editorial-scm.webp.asset.json";
import scmOg from "@/assets/editorial/editorial-scm-og.jpg.asset.json";
import service from "@/assets/editorial/editorial-service-v2.webp.asset.json";
import serviceOg from "@/assets/editorial/editorial-service-v2-og.jpg.asset.json";
import partner from "@/assets/editorial/editorial-partner-v2.webp.asset.json";
import partnerOg from "@/assets/editorial/editorial-partner-v2-og.jpg.asset.json";
import isv from "@/assets/editorial/editorial-isv.webp.asset.json";
import isvOg from "@/assets/editorial/editorial-isv-og.jpg.asset.json";
import guide from "@/assets/editorial/editorial-guide.webp.asset.json";
import guideOg from "@/assets/editorial/editorial-guide-og.jpg.asset.json";

export const EDITORIAL_IMAGE_KEYS = [
  "editorial-default", "editorial-ai", "editorial-bc", "editorial-erp", "editorial-crm", "editorial-finance",
  "editorial-scm", "editorial-service", "editorial-partner", "editorial-isv", "editorial-guide",
] as const;
export type EditorialImageKey = (typeof EDITORIAL_IMAGE_KEYS)[number];

export interface EditorialImageFile { src: string; og: string }
export interface EditorialImageCategory { label: string; alt: string; images: EditorialImageFile[] }

const one = (a: { url: string }, b: { url: string }): EditorialImageFile[] => [{ src: a.url, og: b.url }];

/** En kategori utan egna bilder (tom lista) faller tillbaka på editorial-default. */
export const EDITORIAL_IMAGES: Record<EditorialImageKey, EditorialImageCategory> = {
  "editorial-default": { label: "Aktuellt", alt: "Svensk affärsmiljö med modern arkitektur", images: one(d, dOg) },
  "editorial-ai": { label: "AI & agenter", alt: "Två kollegor går igenom affärsdata tillsammans", images: one(ai, aiOg) },
  "editorial-bc": { label: "Business\u00A0Central", alt: "Medarbetare i ett växande mindre företag med kontor och lager", images: one(bc, bcOg) },
  "editorial-erp": { label: "Affärssystem (ERP)", alt: "Kontor, produktion och lager i samma verksamhet", images: one(erp, erpOg) },
  "editorial-crm": { label: "CRM & försäljning", alt: "Säljare och kund skakar hand i ett möte", images: one(crm, crmOg) },
  "editorial-finance": { label: "Finance", alt: "Controller analyserar ekonomiskt underlag", images: one(finance, financeOg) },
  "editorial-scm": { label: "Supply Chain", alt: "Lager med pallställ och lagermedarbetare", images: one(scm, scmOg) },
  "editorial-service": { label: "Customer Service", alt: "Kundservicemedarbetare med headset i samtal", images: one(service, serviceOg) },
  "editorial-partner": { label: "Partners & kompetens", alt: "Rådgivare leder en workshop med kundens projektgrupp", images: one(partner, partnerOg) },
  "editorial-isv": { label: "Tilläggslösningar (ISV)", alt: "En specialiserad komponent passas in i en större helhet", images: one(isv, isvOg) },
  "editorial-guide": { label: "Guider & verktyg", alt: "Projektgrupp jämför alternativ med checklistor", images: one(guide, guideOg) },
};
