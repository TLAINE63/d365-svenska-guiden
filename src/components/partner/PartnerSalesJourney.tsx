import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Expand,
  FileCheck2,
  FileText,
  Handshake,
  Layers,
  Search,
  Settings,
  Users,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const buyerStages = [
  { title: "Research", text: "Kartlägga behov och hitta alternativ.", icon: Search },
  { title: "Utvärdering", text: "Jämföra lösningar, partners och kostnader.", icon: FileText },
  { title: "Förankring", text: "Bygga intern enighet och beslutsunderlag.", icon: Users },
  { title: "Beslut", text: "Välja partner, starta projekt och avtal.", icon: ClipboardCheck },
];

const salesStages = [
  { title: "Kvalificering", icon: ClipboardCheck },
  { title: "Behovsanalys", icon: Search },
  { title: "Lösningsförslag", icon: Layers },
  { title: "Lösnings\u00ADvalidering", icon: Settings },
  { title: "Offert & förhandling", icon: Handshake },
  { title: "Avtal", icon: FileCheck2 },
];

const afterAgreement = ["Projekt", "Go Live", "Förvaltning & vidareutveckling"];

function JourneyGraphic({ expanded = false }: { expanded?: boolean }) {
  return (
    <div aria-label="Kundens köpprocess, partnerns säljprocess och aktiviteterna efter avtal" className="rounded-xl border border-border bg-background p-3 sm:p-4">
      <h2 className="mb-2 text-base font-bold sm:text-lg">Kundens köpprocess</h2>
      <div className="relative">
        <ol className={cn("grid gap-2", expanded ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-2")}>
          {buyerStages.map(({ title, text, icon: Icon }) => (
            <li key={title} className="flex items-center gap-2.5 rounded-lg bg-foreground px-3 py-2.5 text-background">
              <Icon className="h-6 w-6 shrink-0" aria-hidden="true" />
              <div className="border-l border-background/40 pl-2.5">
                <h3 className="mb-0.5 text-sm font-semibold text-inherit">{title}</h3>
                <p className="text-[11px] leading-snug">{text}</p>
              </div>
            </li>
          ))}
        </ol>
        {expanded && <div className="pointer-events-none absolute bottom-0 left-3/4 top-0 hidden border-l-2 border-dashed border-primary lg:block" aria-hidden="true" />}
        <div className="relative mt-2 flex items-center justify-between gap-3 rounded-lg bg-accent/10 px-3 py-2 text-accent">
          <ArrowLeft className="hidden h-5 w-5 shrink-0 sm:block" aria-hidden="true" />
          <p className="flex-1 text-center text-sm font-bold sm:text-base">d365.se, stöd genom hela beslutsprocessen</p>
          <ArrowRight className="hidden h-5 w-5 shrink-0 sm:block" aria-hidden="true" />
        </div>
      </div>

      <div className={cn("relative mt-3", expanded && "lg:mt-0")}>
        {expanded && (
          <div className="pointer-events-none absolute inset-0 hidden lg:block" aria-hidden="true">
            <div className="absolute bottom-3 left-3/4 top-0 border-l-2 border-dashed border-primary" />
            <div className="absolute bottom-3 left-[calc((100%-40px)/12)] right-1/4 border-t-2 border-primary" />
            <div className="absolute bottom-1 left-[calc((100%-40px)/12)] h-2 border-l-2 border-primary" />
            <div className="absolute -bottom-0.5 left-[calc((100%-40px)/12)] -translate-x-[5px] border-x-[6px] border-x-transparent border-t-[8px] border-t-primary" />
          </div>
        )}
        <div className={cn("relative flex flex-wrap items-center justify-between gap-2", expanded && "lg:block lg:h-[4.25rem]")}>
          <h2 className={cn("text-base font-bold sm:text-lg", expanded && "lg:absolute lg:left-0 lg:top-3")}>Partnerns säljprocess</h2>
          <p className={cn("inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground", expanded && "lg:absolute lg:left-3/4 lg:top-3 lg:-translate-x-1/2")}>
            Första kundkontakt<ArrowDown className={cn("h-4 w-4", expanded && "lg:hidden")} aria-hidden="true" />
          </p>
        </div>
      </div>

      <ol className={cn("mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3", expanded && "lg:grid-cols-6")}>
        {salesStages.map(({ title, icon: Icon }) => (
          <li key={title} className="flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2.5">
            <Icon className="h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
            <span className="min-w-0 text-[13px] font-semibold leading-tight">{title}</span>
          </li>
        ))}
      </ol>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-accent/40 bg-accent/10 px-3 py-2">
        <p className="text-[13px] font-bold text-foreground">Efter avtal</p>
        <ol aria-label="Efter avtal" className="flex flex-wrap items-center gap-1.5">
          {afterAgreement.map((step, index) => (
            <li key={step} className="flex items-center gap-1.5">
              {index > 0 && <ArrowRight className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />}
              <span className="rounded-md border border-border bg-card px-2.5 py-1 text-[13px] font-semibold leading-tight">{step}</span>
            </li>
          ))}
        </ol>
        <p className="text-[13px] font-semibold text-accent lg:ml-auto">d365.se, stöd även efter avtal: tillägg, nya behov och vidareutveckling</p>
      </div>
    </div>
  );
}

export default function PartnerSalesJourney() {
  return (
    <figure className="min-w-0">
      <JourneyGraphic />
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="ghost" className="mt-2 h-auto px-0 text-sm font-semibold text-primary hover:bg-transparent">
            <Expand className="mr-2 h-4 w-4" aria-hidden="true" />Förstora hela köp- och säljprocessen
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[95dvh] w-[calc(100%-2rem)] max-w-6xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Kundens köpprocess och partnerns säljprocess</DialogTitle>
            <DialogDescription>Illustration av köpresan. Stegen kan överlappa och tidpunkten för första kontakt varierar.</DialogDescription>
          </DialogHeader>
          <JourneyGraphic expanded />
        </DialogContent>
      </Dialog>
      <figcaption className="mt-1 text-xs text-muted-foreground">Illustration av köpresan. Stegen kan överlappa och tidpunkten för första kontakt varierar.</figcaption>
    </figure>
  );
}
