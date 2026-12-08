/** Branschbilder som delas av /branscher/ och tilläggskatalogen. */
import tillverkningImg from "@/assets/industries/tillverkning.webp";
import livsmedelsImg from "@/assets/industries/livsmedel.webp";
import handelDistributionImg from "@/assets/industries/handel-distribution.webp";
import detaljhandelImg from "@/assets/industries/detaljhandel.webp";
import modeSportTextilImg from "@/assets/industries/mode-sport-textil.webp";
import konsultforetagImg from "@/assets/industries/konsultforetag.webp";
import byggEntreprenadImg from "@/assets/industries/bygg-entreprenad.webp";
import fastigheterImg from "@/assets/industries/fastigheter.webp";
import energiImg from "@/assets/industries/energi.webp";
import finansForsakringImg from "@/assets/industries/finans-forsakring.webp";
import lakemedelImg from "@/assets/industries/lakemedel-life-science.webp";
import itTechImg from "@/assets/industries/it-tech.webp";
import transportLogistikImg from "@/assets/industries/transport-logistik.webp";
import mediaPublishingImg from "@/assets/industries/media-publishing.webp";
import jordbrukImg from "@/assets/industries/jordbruk-skogsbruk.webp";
import halsaImg from "@/assets/industries/halsa-sjukvard.webp";
import medlemsorganisationerImg from "@/assets/industries/medlemsorganisationer.webp";
import nonprofitImg from "@/assets/industries/nonprofit.webp";
import utbildningImg from "@/assets/industries/utbildning.webp";
import offentligSektorImg from "@/assets/industries/offentlig-sektor.webp";
import uthyrningImg from "@/assets/industries/uthyrning.webp";
import big0 from "@/assets/industries/tillverkning.jpg";
import big1 from "@/assets/industries/livsmedel.jpg";
import big2 from "@/assets/industries/handel-distribution.jpg";
import big3 from "@/assets/industries/detaljhandel.jpg";
import big4 from "@/assets/industries/mode-sport-textil.webp";
import big5 from "@/assets/industries/konsultforetag.jpg";
import big6 from "@/assets/industries/bygg-entreprenad.jpg";
import big7 from "@/assets/industries/fastigheter.jpg";
import big8 from "@/assets/industries/energi.jpg";
import big9 from "@/assets/industries/finans-forsakring.jpg";
import big10 from "@/assets/industries/lakemedel-life-science.jpg";
import big11 from "@/assets/industries/it-tech.jpg";
import big12 from "@/assets/industries/transport-logistik.jpg";
import big13 from "@/assets/industries/media-publishing.jpg";
import big14 from "@/assets/industries/jordbruk-skogsbruk.jpg";
import big15 from "@/assets/industries/halsa-sjukvard.jpg";
import big16 from "@/assets/industries/nonprofit.webp";
import big17 from "@/assets/industries/medlemsorganisationer.jpg";
import big18 from "@/assets/industries/utbildning.jpg";
import big19 from "@/assets/industries/offentlig-sektor.jpg";
import big20 from "@/assets/industries/uthyrning.jpg";

export const INDUSTRY_IMAGES: Record<string, string> = {
 "tillverkning": tillverkningImg,
 "livsmedel-processindustri": livsmedelsImg,
 "grossist-distribution": handelDistributionImg,
 "retail-ehandel": detaljhandelImg,
 "mode-sport-textil": modeSportTextilImg,
 "konsulttjanster": konsultforetagImg,
 "bygg-entreprenad": byggEntreprenadImg,
 "fastighet-forvaltning": fastigheterImg,
 "energi-utilities": energiImg,
 "finans-forsakring": finansForsakringImg,
 "life-science-medtech": lakemedelImg,
 "telekom-it-tjanster": itTechImg,
 "logistik-transport": transportLogistikImg,
 "media-publishing": mediaPublishingImg,
 "jordbruk-skogsbruk": jordbrukImg,
 "halsa-sjukvard": halsaImg,
 "nonprofit-organisationer": nonprofitImg,
 "medlemsorganisationer": medlemsorganisationerImg,
 "utbildning": utbildningImg,
 "offentlig-sektor": offentligSektorImg,
 "uthyrning": uthyrningImg,
};

/** Samma branschbilder i större format, för ytor där bilden bär presentationen (fokusbranscher på Premiumprofilen). */
export const INDUSTRY_IMAGES_LARGE: Record<string, string> = {
 "tillverkning": big0,
 "livsmedel-processindustri": big1,
 "grossist-distribution": big2,
 "retail-ehandel": big3,
 "mode-sport-textil": big4,
 "konsulttjanster": big5,
 "bygg-entreprenad": big6,
 "fastighet-forvaltning": big7,
 "energi-utilities": big8,
 "finans-forsakring": big9,
 "life-science-medtech": big10,
 "telekom-it-tjanster": big11,
 "logistik-transport": big12,
 "media-publishing": big13,
 "jordbruk-skogsbruk": big14,
 "halsa-sjukvard": big15,
 "nonprofit-organisationer": big16,
 "medlemsorganisationer": big17,
 "utbildning": big18,
 "offentlig-sektor": big19,
 "uthyrning": big20,
};

/**
 * Bildens ursprung per bransch. Endast bilder vars ursprung är belagt får en märkning:
 * "ai" = AI-genererad illustration, "foto" = verkligt fotografi, "kund" = bild från kund eller partner.
 * Samtliga 21 nuvarande branschbilder är framtagna med bildgenerering (kontrollerat mot projektets
 * historik 2026-12-08). En bild som byts ut ska få sitt nya ursprung här, annars visas ingen märkning.
 */
export type IndustryImageOrigin = "ai" | "foto" | "kund";
export const INDUSTRY_IMAGE_ORIGIN: Record<string, IndustryImageOrigin> = Object.fromEntries(
  Object.keys(INDUSTRY_IMAGES).map((slug) => [slug, "ai" as const]),
);
export const INDUSTRY_IMAGE_ORIGIN_LABEL: Record<IndustryImageOrigin, string> = {
  ai: "AI-genererad illustrationsbild",
  foto: "Fotografi",
  kund: "Bild från kund",
};
/** Gemensam text under branschkorten; används bara när alla visade bilder är AI-genererade. */
export const INDUSTRY_IMAGES_AI_NOTE = "Branschbilderna är AI-genererade illustrationer av typiska verksamhetsmiljöer.";

