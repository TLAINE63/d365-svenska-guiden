import InspirationPresentation from "@/components/InspirationPresentation";
import decision from "@/assets/partner-deck-01-gemensamt-beslut.webp.asset.json";
import early from "@/assets/partner-deck-02-affaren-borjar-fore-crm.webp.asset.json";
import compass from "@/assets/partner-koparkompass-2027.png.asset.json";
import processes from "@/assets/partner-kopprocess-saljprocess-2027-v2.png.asset.json";
import perspectives from "@/assets/partner-deck-04-kopare-och-partner.webp.asset.json";
import journey from "@/assets/partner-deck-05-den-osynliga-kopresan.webp.asset.json";
import choice from "@/assets/partner-deck-06-kunden-kan-ha-valt-bort-er.webp.asset.json";
import vision from "@/assets/partner-deck-07-vision-2027.webp.asset.json";

const slides = [
  { image: decision, title: "Ett systemval är ett gemensamt beslut", text: "Olika roller behöver olika underlag. Bilden illustrerar möjliga perspektiv, inte vilka personer som deltar i varje systemval." },
  { image: early, title: "Affären börjar före CRM", text: "Köparen kan undersöka och jämföra innan ni får den första förfrågan. En tydlig profil hjälper köparen att förstå vad ni kan bidra med." },
  { image: compass, title: "Från säljtratt till köparkompass", text: "Köparen orienterar sig genom flera källor och förankrar beslutet i sin beslutsgrupp. d365.se ger vägledning genom resan. Bilden är en illustrativ modell, inte en uppmätt köpresa." },
  { image: processes, title: "Första säljmötet kan vara halvlek", text: "Köpprocessen och säljprocessen kan börja vid olika tidpunkter. Detta är en illustrativ modell, inte en uppmätt tidslinje. Faser kan överlappa och ordningen variera." },
  { image: perspectives, title: "Två perspektiv. En gemensam ambition", text: "Köparen får kunskap och verktyg för sitt beslut. Partnern får möjlighet att beskriva när den egna kompetensen passar. Premium påverkar aldrig relevansordningen." },
  { image: journey, title: "Den osynliga köpresan", text: "Sökningar, jämförelser och interna diskussioner kan forma köparens uppfattning före kontakt. Isberget är en illustration, inte en uppmätt fördelning. Premium garanterar inte omnämnanden i AI-svar." },
  { image: choice, title: "Kunden kan ha valt bort er", text: "Hur beskrivs ert företag när köparen själv undersöker marknaden? Detta är en reflektionsfråga, inte ett påstående om att en viss partner har förlorat affärer." },
  { image: vision, title: "Vår ambition för 2027", text: "Att bli Sveriges mest inflytelserika kunskapskälla för beslut kring Dynamics\u00a0365 är en ambition, inte en uppnådd eller uppmätt marknadsposition." },
];

export default function PartnerPresentation() {
  return <InspirationPresentation slides={slides} id="partner-presentation" eyebrow="Inspiration för partners" title="Så fungerar den osynliga köpresan" intro="Åtta bilder om köparens beslut och er närvaro före första kontakten. Bläddra i egen takt." regionLabel="Presentation om köpresan" />;
}
