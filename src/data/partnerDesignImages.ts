import bygg from "@/assets/brand-preview/bygg.jpg.asset.json";
import byggprojekt from "@/assets/brand-preview/byggprojekt.jpg.asset.json";
import designstudio from "@/assets/brand-preview/designstudio.jpg.asset.json";
import industriproduktion from "@/assets/brand-preview/industriproduktion.jpg.asset.json";
import kontrollrum from "@/assets/brand-preview/kontrollrum.jpg.asset.json";
import kunddialog from "@/assets/brand-preview/kunddialog.jpg.asset.json";
import mode from "@/assets/brand-preview/mode.jpg.asset.json";
import samarbete from "@/assets/brand-preview/samarbete.jpg.asset.json";
import specialister from "@/assets/brand-preview/specialister.jpg.asset.json";
import vaxandeForetag from "@/assets/brand-preview/vaxande-foretag.jpg.asset.json";

/** Neutrala illustrationer som kan väljas i Premiumdesign när en partner saknar egen bild. */
export const DESIGN_IMAGES: { url: string; alt: string; position?: string }[] = [
  { url: byggprojekt.url, alt: "Tre personer i varselkläder går igenom en byggplan på en surfplatta", position: "60% 40%" },
  { url: bygg.url, alt: "Flervåningshus under uppförande med byggkran i kvällsljus", position: "70% 50%" },
  { url: industriproduktion.url, alt: "Robotarm vid en automatiserad produktionslina", position: "70% 50%" },
  { url: kontrollrum.url, alt: "Operatör övervakar en processindustri från ett kontrollrum", position: "75% 40%" },
  { url: designstudio.url, alt: "Tre personer går igenom tygprover i en designstudio", position: "60% 40%" },
  { url: mode.url, alt: "Klädställning och vikta plagg i en ljus studio", position: "75% 50%" },
  { url: vaxandeForetag.url, alt: "Tre kollegor vid ett ståbord i ett ljust kontor", position: "65% 40%" },
  { url: samarbete.url, alt: "Tre kollegor som arbetar tillsammans vid ett bord", position: "50% 35%" },
  { url: specialister.url, alt: "Två konsulter i samtal vid en glasvägg med anteckningar", position: "60% 35%" },
  { url: kunddialog.url, alt: "Två personer går igenom diagram på en bärbar dator i kvällsljus", position: "75% 40%" },
];
