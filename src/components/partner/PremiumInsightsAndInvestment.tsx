import { INSIGHT_COLUMNS } from "@/data/premiumValueStory";
import { ORDER_PRICES, FINDERS_FEE_CAP, FINDERS_FEE_CAP_TEXT, FINDERS_FEE_PERIOD_TEXT, FINDERS_FEE_VALUE_TEXT } from "@/lib/partnerOrder";
import { effectiveMonthly, premiumBreakEvenDealValue, premiumDealExample } from "@/lib/premiumValue";
import { BUYER_CHOICE, DEAL_EXAMPLE_VALUE, PREMIUM_VS_BASIC } from "@/data/premiumVsBasic";

const kr = (n: number) => `${n.toLocaleString("sv-SE")}\u00a0kr`;

/** Marknadsinsikter, Grundprofil mot Premium, investering och affärsförmedlingsargumentet. */
export function PremiumInsights() {
  return (
    <>
      <section id="marknadsinsikter" className="py-10 md:py-14 scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-2xl md:text-3xl font-bold mb-3">d365.se Marknadsinsikter</h2>
          <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-6">Som Premiumpartner får ni inte bara räckvidd och synlighet, utan också löpande förståelse för den svenska köparmarknaden. Insikterna sammanställs anonymiserat, visar aldrig namn på besökande företag och visar hur efterfrågan rör sig över tid.</p>
          <div className="grid gap-4 md:grid-cols-2">
            {([["Marknadens efterfrågan", "Vad potentiella kunder söker, jämför och räknar på just nu", INSIGHT_COLUMNS.market], ["Er egen närvaro", "Hur besökarna engagerar sig i ert erbjudande och era experter", INSIGHT_COLUMNS.own]] as const).map(([title, lead, items]) => (
              <div key={title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground mb-3">{lead}</p>
                <ul className="divide-y divide-border text-sm">{items.map((i) => <li key={i.label} className="py-2"><span className="font-medium text-foreground">{i.label}</span><span className="block text-muted-foreground">{i.detail}</span></li>)}</ul>
              </div>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted-foreground">Er egen statistik sammanställs i en månatlig partnerrapport. En fördjupad marknadsanalys skickas kvartalsvis, med möjlighet till gemensam avstämning för Premiumpartners.</p>
        </div>
      </section>
      <section id="grundprofil-premium" className="py-10 md:py-14 bg-secondary/30 border-y border-border scroll-mt-64">
        <div className="container mx-auto max-w-6xl px-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-accent mb-2">{BUYER_CHOICE.eyebrow}</p>
          <h2 className="text-2xl md:text-3xl font-bold mb-3">{BUYER_CHOICE.headline}</h2>
          <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-6">{BUYER_CHOICE.lead} Att finnas med är inte samma sak som att vara synlig.</p>
          <div className="grid gap-4 md:grid-cols-2 mb-8">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Grundprofil</p>
              <h3 className="mt-1 text-xl font-bold">{BUYER_CHOICE.basic.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{BUYER_CHOICE.basic.body}</p>
            </div>
            <div className="rounded-xl border-2 border-accent bg-card p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-accent">Premium</p>
              <h3 className="mt-1 text-xl font-bold">{BUYER_CHOICE.premium.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{BUYER_CHOICE.premium.body}</p>
            </div>
          </div>
          <h3 className="text-xl font-bold mb-3">Vad köparen möter i varje steg</h3>
          <div className="rounded-xl border border-border bg-card text-sm">
            <div className="hidden md:grid md:grid-cols-[1.25fr_1fr_1.35fr_1.1fr] gap-4 border-b border-border bg-muted/40 px-4 py-3 font-semibold" aria-hidden="true">
              <span>Köparens aktivitet</span><span>Grundprofil</span><span>Premium</span><span>Affärsvärde för er</span>
            </div>
            <ol>
              {PREMIUM_VS_BASIC.map((r, i) => (
                <li key={r.step} className="grid gap-2 md:grid-cols-[1.25fr_1fr_1.35fr_1.1fr] md:gap-4 border-b border-border/60 last:border-0 px-4 py-4 md:py-3">
                  <p className="font-semibold text-foreground"><span className="text-accent">{i + 1}.</span> {r.step}</p>
                  <p className="text-muted-foreground"><span className="font-medium text-foreground md:sr-only">Grundprofil: </span>{r.basic}</p>
                  <p className="text-foreground"><span className="font-medium md:sr-only">Premium: </span>{r.premium}</p>
                  <p className="font-medium text-foreground"><span className="font-normal text-muted-foreground md:sr-only">Affärsvärde: </span>{r.value}</p>
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-5 font-semibold">{BUYER_CHOICE.summary.join(" ")}</p>
          <p className="mt-2 max-w-3xl lg:max-w-none text-xs text-muted-foreground">{BUYER_CHOICE.disclaimer}</p>
        </div>
      </section>
    </>
  );
}

export function PremiumInvestment() {
  const breakEven = premiumBreakEvenDealValue(1);
  const ex = premiumDealExample(DEAL_EXAMPLE_VALUE);
  return (
    <section id="premium-investering" className="py-10 md:py-14 scroll-mt-64">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <h2 className="text-2xl md:text-3xl font-bold mb-3">Vad ni investerar</h2>
        <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-6">En närvaro på d365.se kostar mellan {kr(effectiveMonthly(1))} och {kr(effectiveMonthly(3))} per månad vid årsbetalning.</p>
        <div className="grid gap-4 md:grid-cols-3 mb-10">
          {([1, 2, 3] as const).map((n) => (
            <div key={n} className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm font-semibold text-muted-foreground">{n} produktområde{n > 1 ? "n" : ""}</p>
              <p className="text-3xl font-bold mt-1 whitespace-nowrap">{kr(ORDER_PRICES.year[n])}</p>
              <p className="text-sm text-muted-foreground">per år</p>
              <p className="text-lg font-semibold mt-3 whitespace-nowrap">{kr(effectiveMonthly(n))}/mån</p>
              <p className="text-sm text-muted-foreground">vid årsbetalning, alternativt {kr(ORDER_PRICES.month[n])} vid månadsbetalning</p>
            </div>
          ))}
        </div>
        <h3 className="text-xl font-bold mb-3">Premium kan betala sig redan vid en enda förmedlad affär</h3>
        <p className="max-w-3xl lg:max-w-none text-muted-foreground mb-5">Utöver synlighet och marknadsinsikter får Premiumpartners halverad provisionssats vid affärsförmedling. Kundmöten är kostnadsfria för alla partners. Först när en förmedlad kontakt leder till affär utgår en ersättning på 2,5 procent, jämfört med 5 procent för partners med Grundprofil. Ett provisionsunderlag på {kr(breakEven)}, med {FINDERS_FEE_VALUE_TEXT}, täcker därmed hela årsavgiften för ett produktområde genom enbart den lägre ersättningen.</p>
        <div className="grid gap-4 lg:grid-cols-2 mb-6">
          <div className="rounded-xl border-2 border-accent bg-card p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-accent">En förmedlad affär med {kr(ex.dealValue)} i fakturerat konsult- och projektvärde under {FINDERS_FEE_PERIOD_TEXT}</p>
            <dl className="mt-4 grid grid-cols-2 gap-4">
              <div><dt className="text-sm text-muted-foreground">Grundprofil</dt><dd className="text-2xl font-bold whitespace-nowrap">{kr(ex.basicFee)}</dd><dd className="text-xs text-muted-foreground">5 % förmedlingsavgift</dd></div>
              <div><dt className="text-sm text-muted-foreground">Premium</dt><dd className="text-2xl font-bold whitespace-nowrap">{kr(ex.premiumFee)}</dd><dd className="text-xs text-muted-foreground">2,5 % förmedlingsavgift</dd></div>
            </dl>
            <dl className="mt-4 divide-y divide-border border-y border-border text-sm">
              <div className="flex justify-between gap-3 py-2"><dt>Besparing i förmedlingsavgift</dt><dd className="font-semibold whitespace-nowrap">{kr(ex.saving)}</dd></div>
              <div className="flex justify-between gap-3 py-2"><dt>Årsavgift Premium, ett produktområde</dt><dd className="font-semibold whitespace-nowrap">−{kr(ex.annualFee)}</dd></div>
            </dl>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-accent">Nettobesparing inklusive Premiumavgiften</p>
            <p className="text-3xl font-bold whitespace-nowrap">{kr(ex.net)}</p>
            <p className="mt-1 text-sm text-muted-foreground">Dessutom får ni hela årets Premiumförmåner.</p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-border bg-card self-start">
            <table className="w-full text-sm">
              <caption className="text-left px-3 pt-3 font-semibold text-foreground">Förmedlat projektvärde under {FINDERS_FEE_PERIOD_TEXT} som täcker årsavgiften</caption>
              <thead className="bg-muted/50"><tr><th scope="col" className="text-left px-3 py-2">Premiumavtal</th><th scope="col" className="text-right px-3 py-2">Årsavgift</th><th scope="col" className="text-right px-3 py-2">Projektvärde</th></tr></thead>
              <tbody>
                {([1, 2, 3] as const).map((n) => (
                  <tr key={n} className="border-t border-border"><th scope="row" className="text-left px-3 py-2 font-normal">{n} produktområde{n > 1 ? "n" : ""}</th><td className="text-right px-3 py-2 whitespace-nowrap">{kr(ORDER_PRICES.year[n])}</td><td className="text-right px-3 py-2 font-semibold whitespace-nowrap">{kr(premiumBreakEvenDealValue(n))}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="overflow-x-auto border border-border rounded-lg bg-card max-w-2xl">
          <table className="w-full text-sm">
            <thead className="bg-muted/50"><tr><th scope="col" className="text-left px-3 py-2"><span className="sr-only">Villkor</span></th><th scope="col" className="text-right px-3 py-2">Grundprofil</th><th scope="col" className="text-right px-3 py-2">Premium</th></tr></thead>
            <tbody>
              {[["Årsavgift, ett produktområde", kr(0), kr(ORDER_PRICES.year[1])], ["Mötesavgift", kr(0), kr(0)], ["Ersättning vid affär", "5 %", "2,5 %"], ["Högsta avgift per affär", kr(FINDERS_FEE_CAP), kr(FINDERS_FEE_CAP)]].map(([a, b, c]) => (
                <tr key={a} className="border-t border-border"><th scope="row" className="text-left px-3 py-2 font-normal">{a}</th><td className="text-right px-3 py-2 whitespace-nowrap">{b}</td><td className="text-right px-3 py-2 font-semibold whitespace-nowrap">{c}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Kalkylen förutsätter ett separat affärsförmedlingsavtal och en vunnen förmedlad affär. Underlaget är {FINDERS_FEE_VALUE_TEXT}. Inga mötesavgifter tas ut. {FINDERS_FEE_CAP_TEXT} Ingen garanterad volym av kundmöten. Priser exklusive moms; ordinarie priser kan indexregleras årligen.</p>
      </div>
    </section>
  );
}
