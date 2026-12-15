import { useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
/** Manual, local presentation state only: no tracking, forms or partner ordering. */
export type InspirationSlide = { image: { url: string }; title: string; text: string };
type Props = { slides: InspirationSlide[]; id: string; eyebrow: string; title: string; intro: string; regionLabel: string };
export default function InspirationPresentation({ slides, id, eyebrow, title, intro, regionLabel }: Props) {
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
    if (!expanded) api?.rootNode().scrollIntoView({ block: "start", behavior: "instant" });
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
    <section className="py-10 md:py-14 scroll-mt-64" id={id} aria-labelledby={`${id}-title`}>
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-accent">{eyebrow}</p>
        <h2 id={`${id}-title`} className="mb-3 text-2xl font-bold md:text-3xl">{title}</h2>
        <p className="mb-6 text-muted-foreground">{intro}</p>
        <div className="mx-auto w-full max-w-[min(100%,calc((100dvh-20rem)*16/9))] scroll-mt-28 overflow-hidden rounded-xl border border-border bg-card lg:scroll-mt-64" role="region" aria-label={regionLabel} aria-roledescription="bildspel" tabIndex={0} onKeyDown={keyboard}>
          <div ref={viewport} className="overflow-hidden scroll-mt-28 lg:scroll-mt-64">
            <div className="flex touch-pan-y">
              {slides.map((slide, index) => (
                <div key={slide.title} className="min-w-0 flex-[0_0_100%]" aria-hidden={index !== selected}>
                  <img src={slide.image.url} alt={index === selected ? slide.title : ""} width={1200} height={675} loading="lazy" className="block h-auto w-full" />
                </div>
              ))}
            </div>
          </div>
          <div className="border-t border-border px-4 py-2">
            {controls()}
          </div>
          <div className="space-y-4 border-t border-border p-4 sm:p-6">
            <div className="flex flex-wrap justify-center gap-0 sm:gap-1" aria-label="Välj bild">
              {slides.map((slide, index) => <button key={slide.title} type="button" aria-label={`Visa bild ${index + 1}: ${slide.title}`} aria-current={index === selected ? "true" : undefined} onClick={() => go(index)} className="flex h-10 w-9 sm:w-10 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className={`h-2.5 w-2.5 rounded-full ${index === selected ? "bg-primary" : "bg-muted-foreground/40"}`} /></button>)}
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
            <DialogHeader><DialogTitle>{item.title}</DialogTitle><DialogDescription>{item.text}</DialogDescription></DialogHeader>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Förstorad presentationsbild">
              <img src={item.image.url} alt={item.title} width={1200} height={675} className="h-auto max-h-[calc(100dvh-16rem)] w-full object-contain" />
            </div>
            {controls()}
          </DialogContent>
        </Dialog>
      </div>
    </section>
  );
}