import InspirationPresentation from "@/components/InspirationPresentation";
import image1 from "@/assets/isv-deck-01-kundanpassning.webp.asset.json";
import image2 from "@/assets/isv-deck-02.webp.asset.json";
import image3 from "@/assets/isv-deck-03.webp.asset.json";
import image4 from "@/assets/isv-deck-04.webp.asset.json";
import image5 from "@/assets/isv-deck-05.webp.asset.json";
import image6 from "@/assets/isv-deck-06.webp.asset.json";
import image7 from "@/assets/isv-deck-07.webp.asset.json";
import image8 from "@/assets/isv-deck-08.webp.asset.json";
const slides = [
  { image: image1, title: "Kunden söker efter ett problem", text: "En tydlig beskrivning av verksamhetsnyttan hjälper köpare att förstå när er produkt är relevant. Bilden visar fiktiva lösningar, inte sökresultat." },
  { image: image2, title: "Konkurrensen börjar med kända alternativ", text: "Köparen kan jämföra tilläggsprodukter med befintliga funktioner och egenutveckling. Bilden är ett illustrativt exempel, inte en bedömning av namngivna produkter." },
  { image: image3, title: "Gör produkten förstådd i partnerkanalen", text: "Beskriv vad produkten löser och hur den kan användas i kundprojekt. Bilden illustrerar möjliga kontaktvägar, inte registrerade återförsäljare eller garanterade affärer." },
  { image: image4, title: "Vilket underlag hittar AI-tjänster?", text: "Tydlig produktinformation ger ett begripligt underlag för människor och söktjänster. ISV Presence garanterar aldrig AI-omnämnanden eller rekommendationer." },
  { image: image5, title: "Produktvalet kan börja före förfrågan", text: "Köpare kan undersöka alternativ innan de tar kontakt. Tidslinjen är en illustrativ modell, inte uppmätt beteende; steg kan överlappa och ordningen variera." },
  { image: image6, title: "Visa alternativet till egenutveckling", text: "Gör det tydligt vilka behov er befintliga produkt löser. Egenutveckling kan fortfarande vara rätt val; bilden visar ingen generell rekommendation." },
  { image: image7, title: "Från katalogpost till begriplig produkt", text: "ISV Presence ger utrymme för en tydligare produktpresentation. Logotyp, webblänk och kontakt följer programmets verifieringsvillkor. Betalning ger aldrig högre relevans eller automatisk verifiering." },
  { image: image8, title: "Bli möjlig att upptäcka och utvärdera", text: "Ge kunder och partners underlag att förstå när er produkt passar. Budskapet är en reflektionsfråga, inte statistik över förlorade affärer eller ett löfte om nya leads." },
];
export default function IsvPresentation() {
  return <InspirationPresentation slides={slides} id="isv-presentation" eyebrow="Inspiration för ISV-leverantörer" title="Det osynliga produktvalet" intro="Åtta bilder om hur kunder och partners upptäcker, jämför och förstår tilläggslösningar. Bläddra i egen takt." regionLabel="Presentation om produktvalet" />;
}
