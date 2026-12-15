import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import decision from "@/assets/partner-deck-01-gemensamt-beslut.webp.asset.json";
import early from "@/assets/partner-deck-02-affaren-borjar-fore-crm.webp.asset.json";
import processes from "@/assets/partner-deck-03-kopprocess-och-saljprocess.webp.asset.json";
import perspectives from "@/assets/partner-deck-04-kopare-och-partner.webp.asset.json";
import journey from "@/assets/partner-deck-05-den-osynliga-kopresan.webp.asset.json";
import choice from "@/assets/partner-deck-06-kunden-kan-ha-valt-bort-er.webp.asset.json";
import vision from "@/assets/partner-deck-07-vision-2027.webp.asset.json";

const slides = [
  { image: decision, title: "Ett systemval är ett gemensamt beslut", text: "Olika roller behöver olika underlag. Bilden illustrerar möjliga perspektiv, inte vilka personer som deltar i varje systemval." },
  { image: early, title: "Affären börjar före CRM", text: "Köparen kan undersöka och jämföra innan ni får den första förfrågan. En tydlig profil hjälper köparen att förstå vad ni kan bidra med." },
  { image: processes, title: "Första säljmötet kan vara halvlek", text: "Köpprocessen och säljprocessen kan börja vid olika tidpunkter. Detta är en illustrativ modell, inte en uppmätt tidslinje. Faser kan överlappa och ordningen variera." },
  { image: perspectives, title: "Två perspektiv. En gemensam ambition", text: "Köparen får kunskap och verktyg för sitt beslut. Partnern får möjlighet att beskriva när den egna kompetensen passar. Premium påverkar aldrig relevansordningen." },
  { image: journey, title: "Den osynliga köpresan", text: "Sökningar, jämförelser och interna diskussioner kan forma köparens uppfattning före kontakt. Isberget är en illustration, inte en uppmätt fördelning. Premium garanterar inte omnämnanden i AI-svar." },
  { image: choice, title: "Kunden kan ha valt bort er", text: "Hur beskrivs ert företag när köparen själv undersöker marknaden? Detta är en reflektionsfråga, inte ett påstående om att en viss partner har förlorat affärer." },
  { image: vision, title: "Vår ambition för 2027", text: "Att bli Sveriges mest inflytelserika kunskapskälla för beslut kring Dynamics\u00a0365 är en ambition, inte en uppnådd eller uppmätt marknadsposition." },
];

/** Manual, local presentation state only: no tracking, forms or partner ordering. */
export default function PartnerPresentation() {
  const [viewport, api] = useEmblaCarousel({ loop: false });
  const [selected, setSelected] = useState(0);
  const [expanded, setExpanded] = useState(false);
  useEffect(() => {
    if (!api) return;
    const sync = () => setSelected(api.selectedScrollSnap());
    sync();
    api.on("select", sync);
    api.on("reInit", sync);
    return () => { api.off("select", sync); api.off("reInit", sync); };
  }, [api]);
  const go = (index: number) => {
    const next = Math.max(0, Math.min(slides.length - 1, index));
    api?.scrollTo(next, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  const item = slides[selected];
  const controls = () => (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button variant="outline" size="icon" aria-label="Föregående bild" disabled={selected === 0} onClick={() => go(selected - 1)}><ArrowLeft className="h-4 w-4" aria-hidden="true" /></Button>
      <p className="text-sm font-medium tabular-nums" aria-live="polite" aria-atomic="true">Bild {selected + 1} av {slides.length}</p>
      <Button variant="outline" size="icon" aria-label="Nästa bild" disabled={selected === slides.length - 1} onClick={() => go(selected + 1)}><ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
    </div>
  );
  const keyboard = (event: React.KeyboardEvent) => {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      go(selected + (event.key === "ArrowRight" ? 1 : -1));
    }
  };
  return (
    <section className="py-10 md:py-14" aria-labelledby="partner-presentation-title">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">Inspiration för partners</p>
        <h2 id="partner-presentation-title" className="mb-3 text-2xl font-bold md:text-3xl">Så fungerar den osynliga köpresan</h2>
        <p className="mb-6 text-muted-foreground">Sju bilder om köparens beslut och er närvaro före första kontakten. Bläddra i egen takt.</p>
        <div className="overflow-hidden rounded-xl border border-border bg-card" role="region" aria-label="Presentation om köpresan" aria-roledescription="bildspel" tabIndex={0} onKeyDown={keyboard}>
          <div ref={viewport} className="overflow-hidden">
            <div className="flex touch-pan-y">
              {slides.map((slide, index) => (
                <div key={slide.title} className="min-w-0 flex-[0_0_100%]" aria-hidden={index !== selected}>
                  <img src={slide.image.url} alt={index === selected ? slide.title : ""} width={1200} height={675} loading="lazy" className="aspect-video w-full object-contain" />
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4 border-t border-border p-4 sm:p-6">
            {controls()}
            <div className="flex flex-wrap justify-center gap-1" aria-label="Välj bild">
              {slides.map((slide, index) => <button key={slide.title} type="button" aria-label={`Visa bild ${index + 1}: ${slide.title}`} aria-current={index === selected ? "true" : undefined} onClick={() => go(index)} className="flex h-10 w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className={`h-2.5 w-2.5 rounded-full ${index === selected ? "bg-primary" : "bg-muted-foreground/40"}`} /></button>)}
            </div>
            <div className="min-h-[7rem]">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button variant="outline" onClick={() => setExpanded(true)}><Expand className="mr-2 h-4 w-4" aria-hidden="true" />Förstora presentationen</Button>
              {selected === slides.length - 1 && <Button asChild><a href="#priser-innehall">Se priser och villkor<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" /></a></Button>}
            </div>
            <p className="text-xs text-muted-foreground">Svep på mobilen eller använd piltangenterna när presentationen är markerad. Bilderna är inspiration, inte besöksstatistik.</p>
          </div>
        </div>
        <Dialog open={expanded} onOpenChange={setExpanded}>
          <DialogContent className="w-[calc(100%-2rem)] max-w-6xl max-h-[95dvh] overflow-y-auto" onKeyDown={keyboard}>
            <DialogHeader><DialogTitle>{item.title}</DialogTitle><DialogDescription>{item.text} På liten skärm kan ni dra bilden åt sidan för att läsa detaljerna.</DialogDescription></DialogHeader>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Förstorad presentationsbild">
              <img src={item.image.url} alt={item.title} width={1200} height={675} className="h-auto w-full min-w-[960px]" />
            </div>
            {controls()}
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
}