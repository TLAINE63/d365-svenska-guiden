import { Link } from "react-router-dom";
import { Building2, Factory, Handshake, Sparkles, ShoppingCart, Truck, HardHat, Briefcase, LayoutGrid, FolderCheck, ArrowRight, type LucideIcon } from "lucide-react";
import { track } from "@/lib/track";
import { homeSectionHeading } from "@/components/home/DecisionModel";

/** Produktingångar. Äldre produktnamn hjälper besökaren att känna igen sin nuvarande lösning. */
export const HOME_PRODUCTS: { icon: LucideIcon; title: string; text: string; to: string }[] = [
  { icon: Building2, title: "Business\u00A0Central", text: "Affärssystem, tidigare NAV och Navision.", to: "/businesscentral/" },
  { icon: Factory, title: "Finance & Supply\u00A0Chain", text: "Avancerat affärssystem (ERP), tidigare AX och Axapta.", to: "/finance-supply-chain/" },
  { icon: Handshake, title: "CRM och kundrelationer", text: "Försäljning, kundservice, marknad och fältservice. Tidigare Dynamics CRM.", to: "/crm/" },
  { icon: Sparkles, title: "AI, Copilot och Power\u00A0Platform", text: "Intelligenta och automatiserade affärsprocesser.", to: "/copilot/" },
];

/** Branschingångar till befintliga branschsidor, plus hela listan. */
export const HOME_INDUSTRIES: { icon: LucideIcon; label: string; to: string }[] = [
  { icon: Factory, label: "Tillverkning", to: "/branscher/tillverkning/" },
  { icon: ShoppingCart, label: "Handel", to: "/branscher/retail-ehandel/" },
  { icon: Truck, label: "Distribution", to: "/branscher/grossist-distribution/" },
  { icon: HardHat, label: "Bygg & projekt", to: "/branscher/bygg-entreprenad/" },
  { icon: Briefcase, label: "Tjänstebolag", to: "/branscher/konsulttjanster/" },
  { icon: LayoutGrid, label: "Alla branscher", to: "/branscher/" },
];

const block = "mt-8 border-t border-[hsl(var(--line-dark))] pt-7 sm:mt-10 sm:pt-8";
const tile =
  "group rounded-lg border border-primary-foreground/20 bg-primary-foreground/[0.04] transition-colors hover:border-primary-foreground/70 hover:bg-primary-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent-dark-zone))]";

/** Produkter, branscher och Min plan i startsidans mörka inledning. Bara länkar till befintliga sidor. */
const HomeEntrySections = () => (
  <>
    <nav aria-labelledby="losningar-rubrik" className={block}>
      <h2 id="losningar-rubrik" className={homeSectionHeading}>Utforska lösningarna</h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
        {HOME_PRODUCTS.map((p) => (
          <li key={p.to}>
            <Link to={p.to} onClick={() => track("home_product_click", { product: p.to })} className={`${tile} flex h-full flex-col gap-1.5 p-4 lg:p-5`}>
              <p.icon className="h-5 w-5 text-[hsl(var(--accent-dark-zone))]" aria-hidden="true" />
              <span className="text-[16px] font-bold leading-tight text-primary-foreground lg:text-[17px]">
                {p.title} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span>
              </span>
              <span className="text-[13.5px] leading-snug text-primary-foreground/70">{p.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>

    <nav aria-labelledby="bransch-rubrik" className={block}>
      <h2 id="bransch-rubrik" className={homeSectionHeading}>Lösningar för er bransch</h2>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {HOME_INDUSTRIES.map((i) => (
          <li key={i.to}>
            <Link to={i.to} onClick={() => track("home_industry_click", { industry: i.to })} className={`${tile} flex min-h-[64px] flex-col items-center justify-center gap-1.5 px-3 py-3 text-center text-[13.5px] font-semibold text-primary-foreground`}>
              <i.icon className="h-5 w-5 text-[hsl(var(--accent-dark-zone))]" aria-hidden="true" />
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>

    <Link to="/underlag/" onClick={() => track("home_plan_click", {})} className={`${tile} mt-6 flex items-center gap-4 p-4 sm:mt-8 lg:p-5`}>
      <FolderCheck className="h-6 w-6 shrink-0 text-[hsl(var(--accent-dark-zone))]" aria-hidden="true" />
      <span className="flex-1">
        <span className="block text-[16px] font-bold leading-tight text-primary-foreground">Samla ert beslutsunderlag i Min plan</span>
        <span className="mt-1 block text-[13.5px] leading-snug text-primary-foreground/70">Spara era val och beräkningar utan konto, och återkom när ni är redo för nästa steg.</span>
      </span>
      <ArrowRight className="h-5 w-5 shrink-0 text-[hsl(var(--accent-dark-zone))] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
    </Link>
  </>
);

export default HomeEntrySections;
