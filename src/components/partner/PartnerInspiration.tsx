import { Expand } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import journey from "@/assets/partner-buying-journey.webp.asset.json";
import comparison from "@/assets/partner-comparison.webp.asset.json";
import ai from "@/assets/partner-ai-sources.webp.asset.json";
import early from "@/assets/partner-early-evaluation.webp.asset.json";

const illustrations = {
  journey: {
    image: journey,
    width: 1774, height: 887,
    title: "Affären börjar före första kundmötet",
    description: "Köparen kan orientera sig, jämföra och förankra sitt beslut innan er säljprocess börjar. En aktuell profil hjälper köparen att förstå när er kompetens passar.",
    alt: "Illustration av kundens köpprocess från behov till beslut ovanför partnerns säljprocess med möte, demo och offert.",
  },
  comparison: {
    image: comparison,
    width: 1672, height: 941,
    title: "Ge köparen underlag för sin kortlista",
    description: "Branschkompetens, team, leverans och referenser gör det lättare att jämföra. Bilden är ett fiktivt exempel, inte ett verkligt partnerresultat. Premium påverkar aldrig relevansordningen.",
    alt: "Fiktiv partnerjämförelse med branschkompetens, team, geografisk närvaro, leveransmodell och referenser inför en kortlista.",
  },
  ai: {
    image: ai,
    width: 1672, height: 941,
    title: "Vilket underlag hittar AI om er?",
    description: "Illustrationen visar en möjlig situation, inte en faktisk AI-rekommendation. Tydliga och aktuella källor beskriver er kompetens, men Premium garanterar varken omnämnanden eller placering i AI-svar.",
    alt: "Illustrativ AI-sökpanel med fiktiva partners som väcker frågan om hur företag beskrivs i AI-svar.",
  },
  early: {
    image: early,
    width: 1672, height: 941,
    title: "Visa er kompetens innan kunden tar kontakt",
    description: "Köparen kan läsa guider, jämföra system och besöka partnerprofiler före första samtalet. Beskriv era typiska kunder, branscher och projekt med konkreta belägg. Bilden illustrerar en möjlig köpresa, inte uppmätt trafik.",
    alt: "Illustration av köparens väg genom AI-sökningar, Google, partnerprofiler, systemjämförelser och interna diskussioner fram till ett val.",
  },
};

/** Editorial illustrations only, never evidence of measured traffic or partner fit. */
export default function PartnerInspiration({ variant }: { variant: keyof typeof illustrations }) {
  const item = illustrations[variant];
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" className="group block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset" aria-label={`Förstora bilden: ${item.title}`}>
            <img src={item.image.url} alt={item.alt} width={item.width} height={item.height} loading="lazy" className="w-full h-auto" />
            <span className="flex items-center justify-end gap-2 px-4 py-2 text-sm text-primary group-hover:underline"><Expand className="h-4 w-4" aria-hidden="true" />Förstora bilden</span>
          </button>
        </DialogTrigger>
        <DialogContent className="w-[calc(100%-2rem)] max-w-6xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{item.title}</DialogTitle>
            <DialogDescription>{item.description} På liten skärm kan ni dra bilden åt sidan för att läsa detaljerna.</DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Förstorad inspirationsbild">
            <img src={item.image.url} alt={item.alt} className="w-full min-w-[960px] h-auto" />
          </div>
        </DialogContent>
      </Dialog>
      <figcaption className="px-5 pb-5">
        <p data-heading className="font-semibold text-foreground">{item.title}</p>
        <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
      </figcaption>
    </figure>
  );
}