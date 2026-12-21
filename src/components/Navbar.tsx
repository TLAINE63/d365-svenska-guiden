import { track } from "@/lib/track";
import { isSeriesPublic } from "@/lib/tidsresan";
import { Link, useLocation } from "react-router-dom";
const companyLogo = "/d365-logo.svg";
import { Menu, ChevronDown, Sparkles, ArrowRight } from "lucide-react";
import RegionLanguageSwitcher from "./RegionLanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { hasPlanStarted, usePlanMeta } from "@/lib/d365Plan";
import { usePlan2027 } from "@/lib/plan2027/store";
import { isEmptyPlan, savedOptionCount } from "@/lib/plan2027/model";
import { SYSTEMKOLLEN_PUBLISHED } from "@/lib/systemkollen";

type NavLinkItem = { label: string; path?: string; href?: string; strong?: boolean; /** Produktnamn som visas under behovet (behov först, produkt sedan). */ product?: string };
type NavGroup = { heading?: string; items: NavLinkItem[] };
type NavMenu = { label: string; groups: NavGroup[]; /** Rad över hela menybredden under kolumnerna. */ footer?: NavGroup };

/** Länken till Systemkollen visas först när sidan är publicerad. */
const SYSTEMKOLLEN: NavLinkItem[] = SYSTEMKOLLEN_PUBLISHED ? [{ label: "Systemkollen", path: "/systemkollen/" }] : [];
const PARTNER_SEARCH = "/valjdynamics365partner/";

const ISV = "/tillagg/";

/** Huvudnavigation (6 block): ERP | CRM | Branscher | Tilläggslösningar | Guider & verktyg | Partners & kompetens.
 *  Inom varje meny: orientera → applikationer/fördjupning → partner. ERP och CRM har samma struktur. */
export const MENUS: NavMenu[] = [
  {
    label: "Affärssystem / ERP",
    groups: [
      {
        heading: "Välja eller byta affärssystem",
        items: [
          { label: "Välja eller byta affärssystem", path: "/affarssystem/", strong: true },
          { label: "Behovsanalys affärssystem", path: "/ERPbehovsanalys/" },
          { label: "Priser & kostnadskalkylator", path: "/kostnad/" },
          { label: "Jämför: Business\u00A0Central vs F&SCM", path: "/affarssystem/#comparison-intro" },
          { label: "NAV/Navision till Business\u00A0Central", path: "/nav-till-business-central/" },
          { label: "Upphandlingsguiden", path: "/upphandlingsguiden/" },
          ...SYSTEMKOLLEN,
        ],
      },
      {
        heading: "Microsofts lösningar",
        items: [
          { label: "Ekonomi och affärssystem", product: "Dynamics\u00A0365 Business\u00A0Central", path: "/businesscentral" },
          { label: "Ekonomi, produktion och logistik för större företag", product: "Dynamics\u00A0365 Finance & Supply Chain Management", path: "/finance-supply-chain" },
          { label: "Projekt och resurser", product: "Dynamics\u00A0365 Project Operations", path: "/d365projectoperations" },
          { label: "Handel och butik", product: "Dynamics\u00A0365 Commerce", path: "/d365commerce" },
          { label: "Personal och HR", product: "Dynamics\u00A0365 Human Resources", path: "/d365humanresources" },
        ],
      },
      {
        heading: "Hitta partner",
        items: [
          { label: "Jämför Business\u00A0Central-partners", path: "/business-central-partners-sverige/" },
          { label: "Jämför F&SCM-partners", path: "/finance-supply-chain-partners-sverige/" },
        ],
      },
    ],
  },
  {
    label: "CRM",
    groups: [
      {
        heading: "Välja eller byta system",
        items: [
          { label: "Välja eller byta CRM-system", path: "/crm/", strong: true },
          { label: "Behovsanalys sälj och marknad", path: "/CRMbehovsanalys/" },
          { label: "Behovsanalys kundservice", path: "/kundservice-behovsanalys/" },
          { label: "Priser & licenser för CRM", path: "/kostnad/" },
          { label: "Välj system för kundservice & ärenden", path: "/kundservicesystem/" },
          { label: "Välj system för marketing automation (MA)", path: "/d365marketing" },
          { label: "Välj system för fältservice", path: "/faltservicesystem/" },
          { label: "Copilot vs CRM: beslutsstöd", path: "/crm/#copilot-crm-underlag" },
        ],
      },
      {
        heading: "Microsofts lösningar",
        items: [
          { label: "Sälj och kundrelationer", product: "Dynamics\u00A0365 Sales", path: "/d365sales" },
          { label: "Marketing automation (MA)", product: "Customer Insights", path: "/d365marketing" },
          { label: "Kundservice och ärenden", product: "Customer Service", path: "/d365customerservice" },
          { label: "Kontaktcenter och kundkommunikation", product: "Contact Center", path: "/d365contactcenter" },
          { label: "Service ute hos kund", product: "Field Service", path: "/d365fieldservice" },
        ],
      },
      {
        heading: "Hitta partner",
        items: [
          { label: "Hitta CRM-partner", path: "/dynamics-365-crm-partners-sverige/" },
          { label: "Partners för sälj och kundrelationer", path: `${PARTNER_SEARCH}?apps=Sales` },
          { label: "Partners för kundservice", path: `${PARTNER_SEARCH}?apps=Customer%20Service` },
          { label: "Partners för contact center", path: `${PARTNER_SEARCH}?apps=Contact%20Center` },
          { label: "Partners för field service", path: `${PARTNER_SEARCH}?apps=Field%20Service` },
        ],
      },
    ],
  },
  {
    label: "Branscher",
    groups: [
      {
        heading: "Utforska branschlösningar",
        items: [
          { label: "Alla branscher", path: "/branscher/", strong: true },
          { label: "Tillverkning", path: "/branscher/tillverkning/" },
          { label: "Grossist & distribution", path: "/branscher/grossist-distribution/" },
          { label: "Bygg, entreprenad & installation", path: "/branscher/bygg-entreprenad/" },
          { label: "Konsulttjänster", path: "/branscher/konsulttjanster/" },
          { label: "Fastighet & förvaltning", path: "/branscher/fastighet-forvaltning/" },
          { label: "Offentlig sektor", path: "/branscher/offentlig-sektor/" },
        ],
      },
      { heading: "Fördjupa", items: [{ label: "Partners per bransch", path: "/partners-per-bransch/" }] },
    ],
  },
  {
    label: "Tilläggslösningar",
    groups: [
      {
        heading: "Hitta tillägg efter behov",
        items: [
          { label: "Sök bland 200+ tilläggslösningar", path: ISV, strong: true },
          { label: "Tillägg för Business Central", path: `${ISV}business-central/` },
          { label: "Tillägg för Finance & Supply Chain", path: `${ISV}finance-supply-chain/` },
          { label: "Tillägg för CRM (Customer Engagement)", path: `${ISV}crm/` },
        ],
      },
    ],
  },
  {
    label: "Guider & verktyg",
    groups: [
      {
        heading: "Kom igång",
        items: [
          { label: "Upphandlingsguiden", path: "/upphandlingsguiden/", strong: true },
          { label: "Min D365-plan", path: "/underlag/" },
          { label: "Starta behovsguiden", path: "/kom-igang/" },
          ...SYSTEMKOLLEN,
          { label: "AI Readiness", path: "/ai-readiness/" },
          { label: "Redan Dynamics-kund", path: "/befintlig-kund/" },
        ],
      },
      {
        heading: "Förstå behovet",
        items: [
          { label: "Behovsanalys affärssystem", path: "/ERPbehovsanalys/" },
          { label: "Behovsanalys sälj och marknad", path: "/CRMbehovsanalys/" },
          { label: "Behovsanalys kundservice", path: "/kundservice-behovsanalys/" },
          { label: "Kravspecifikation", path: "/kravspecifikation/" },
          { label: "Beslutsmognadsindex", path: "/beslutsmognad/" },
        ],
      },
      {
        heading: "Planera investeringen",
        items: [
          { label: "Vad kostar Dynamics\u00A0365?", path: "/kostnad/" },
          { label: "Pris- och omfattningskalkylator", path: "/implementationskalkylator/" },
          { label: "Affärsnytta & ROI", path: "/verksamhetsvardering/" },
          { label: "Jämförelser", path: "/jamfor/" },
        ],
      },
      {
        heading: "Inför beslut",
        items: [
          { label: "Min kortlista", path: "/kortlista/" },
          { label: "Granska offert innan ni skriver på", path: "/second-opinion/?typ=fore-avtal" },
        ],
      },
    ],
    footer: {
      heading: "Fördjupa dig",
      items: [
        { label: "AI & agenter: samling", path: "/ai/", strong: true },
        { label: "AI med Copilot och agenter", path: "/aioversikt" },
        { label: "Kunskapscenter", path: "/kunskapscenter" },
        ...(isSeriesPublic() ? [{ label: "Tidsresan", path: "/tidsresan/" }] : []),
        { label: "Videointervjuer: d365.se INSIDE", path: "/d365-inside/" },
        { label: "Välj ditt område/roll", path: "/roller/" },
        { label: "Översikt: alla guider", path: "/guider/" },
      ],
    },
  },
  {
    label: "Partners & kompetens",
    groups: [
      {
        heading: "Hitta och jämför",
        items: [
          { label: "Hitta partner", path: "/valjdynamics365partner/", strong: true },
          { label: "Så väljer du partner", path: "/guider/valja-dynamics-365-partner/" },
          { label: "Jämför partners", path: "/jamfor-partners/" },
          { label: "Partners per bransch", path: "/partners-per-bransch/" },
          { label: "Min kortlista", path: "/kortlista/" },
          { label: "Granska offert innan ni skriver på", path: "/second-opinion/?typ=fore-avtal" },
        ],
      },
      {
        heading: "När du redan har Dynamics",
        items: [
          { label: "Byta partner?", path: "/guider/byta-dynamics-partner/" },
          { label: "Hitta kompetens", path: "/kompetens/" },
          { label: "Second opinion", path: "/second-opinion/?typ=befintlig" },
        ],
      },
      { heading: "Om partnermarknaden", items: [{ label: "Partnernytt", path: "/partnernytt/" }] },
    ],
  },
];

/** Toppradens samlade ingång till allt löpande innehåll. Alla adresser är befintliga sidor. */
export const AKTUELLT_MENU: { label: string; note?: string; path: string; strong?: boolean }[] = [
  { label: "Allt aktuellt", path: "/aktuellt/", strong: true },
  { label: "Nyheter och analyser", note: "d365.se:s redaktionella innehåll", path: "/aktuellt/?typ=analys" },
  { label: "Partnernytt", note: "Nyheter från partnerekosystemet", path: "/partnernytt/" },
  { label: "Kundcase", note: "Erfarenheter från verkliga projekt", path: "/aktuellt/?typ=kundcase" },
  { label: "d365.se INSIDE", note: "Intervjuer och fördjupningar", path: "/d365-inside/" },
  { label: "Event och webbinarier", note: "Kommande aktiviteter", path: "/aktuellt/?typ=event" },
];


import { forwardRef, type ComponentPropsWithoutRef } from "react";

type ItemLinkProps = ComponentPropsWithoutRef<"a"> & { item: NavLinkItem };

/** Måste vidarebefordra ref och props: Radix Slot (DropdownMenuItem/SheetClose asChild)
 *  klonar barnet och smälter in ref, onClick, tabIndex m.m. Utan detta går
 *  tangentbordsnavigation i menyn och stängning av mobilmenyn förlorade. */
const ItemLink = forwardRef<HTMLAnchorElement, ItemLinkProps>(({ item, ...props }, ref) =>
  item.href ? (
    <a ref={ref} href={item.href} {...props}>{item.label}</a>
  ) : (
    <Link ref={ref} to={item.path!} {...props} aria-label={item.product ? `${item.label}: ${item.product}` : undefined}>
      {item.product ? (
        <span className="flex flex-col">
          <span>{item.label}</span>
          <span className="whitespace-nowrap text-xs font-normal text-muted-foreground group-hover:text-primary/80 group-data-[highlighted]:text-primary/80">{item.product}</span>
        </span>
      ) : (
        item.label
      )}
      {item.path === "/underlag/" && <PlanStartedBadge />}
    </Link>
  )
);
ItemLink.displayName = "ItemLink";

/** Siffran vid Min plan: antal unika sparade produkter och partners. Ingen nolla vid tom plan. */
const PlanCount = () => {
  const n = savedOptionCount(usePlan2027());
  if (!n) return null;
  return (
    <span data-plan-count className="ml-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[hsl(var(--accent))] px-1.5 align-middle text-[11px] font-semibold leading-none text-white">
      <span aria-hidden="true">{n}</span><span className="sr-only">, {n === 1 ? "1 sparat alternativ" : `${n} sparade alternativ`}</span>
    </span>
  );
};

/** Diskret markering vid "Min D365-plan" när besökaren har en påbörjad plan sparad lokalt. */
const PlanStartedBadge = () => {
  const meta = usePlanMeta();
  const plan = usePlan2027();
  if (!hasPlanStarted(meta) && isEmptyPlan(plan)) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-[hsl(var(--accent))] px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
      Påbörjad
    </span>
  );
};

const triggerClass =
  "text-sm font-medium text-white hover:text-[hsl(var(--signature))] hover:bg-transparent transition-colors px-0 focus-visible:ring-2 focus-visible:ring-[hsl(var(--signature))]";

const DesktopMenu = ({ menu }: { menu: NavMenu }) => (
  <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button onClick={() => track("nav_menu_open", { menu: menu.label })} variant="ghost" className={triggerClass}>
        {menu.label}
        <ChevronDown className="ml-1 h-4 w-4" aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent
      align="start"
      className={`bg-background border border-border z-50 max-h-[80vh] overflow-y-auto p-2 rounded-xl shadow-xl ${
        menu.groups.length >= 4 ? "w-[min(1040px,95vw)]" : menu.groups.length === 3 ? "w-[min(920px,95vw)]" : menu.groups.length === 2 ? "w-[min(540px,95vw)]" : "w-[380px]"
      }`}
    >
      <div
        className={`grid gap-1 ${
          menu.groups.length >= 4 ? "grid-cols-4" : menu.groups.length === 3 ? "grid-cols-[1fr_1.4fr_1fr]" : menu.groups.length === 2 ? "grid-cols-2" : "grid-cols-1"
        } divide-x divide-border`}
      >
        {menu.groups.map((g, gi) => (
          <div key={gi} className="px-2 py-1">
            {g.heading && (
              <DropdownMenuLabel className="px-2 pb-2 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {g.heading}
              </DropdownMenuLabel>
            )}
            <div className="flex flex-col gap-0.5">
              {g.items.map((item) => (
                <DropdownMenuItem key={item.path ?? item.href} asChild>
                  <ItemLink
                    item={item}
                    className={`group cursor-pointer rounded-lg px-3 py-2.5 text-sm leading-snug transition-colors ${
                      item.strong
                        ? "mb-1 border border-primary/30 bg-primary/5 font-semibold text-primary hover:bg-primary/10 focus:bg-primary/10 hover:text-primary focus:text-primary data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary"
                        : "text-foreground hover:bg-primary/10 focus:bg-primary/10 hover:text-primary focus:text-primary data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary"
                    }`}
                  />
                </DropdownMenuItem>
              ))}
            </div>
          </div>
        ))}
      </div>
      {menu.footer && (
        <div className="mt-2 border-t border-border px-2 pt-2">
          {menu.footer.heading && (
            <DropdownMenuLabel className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {menu.footer.heading}
            </DropdownMenuLabel>
          )}
          <div className="flex flex-wrap gap-x-1 gap-y-0.5">
            {menu.footer.items.map((item) => (
              <DropdownMenuItem key={item.path ?? item.href} asChild>
                <ItemLink
                  item={item}
                  className="group cursor-pointer rounded-lg px-3 py-2 text-sm leading-snug text-foreground transition-colors hover:bg-primary/10 hover:text-primary focus:bg-primary/10 focus:text-primary data-[highlighted]:bg-primary/10 data-[highlighted]:text-primary"
                />
              </DropdownMenuItem>
            ))}
          </div>
        </div>
      )}
    </DropdownMenuContent>
  </DropdownMenu>
);

const utilityLink = "font-medium text-white/70 hover:text-[hsl(var(--signature))] transition-colors";
const mobileLink = "block py-1.5 text-base font-medium text-muted-foreground hover:text-[hsl(var(--signature))] transition-colors";

const Navbar = () => {
  const { pathname } = useLocation();
  const aktuelltMenu = AKTUELLT_MENU;
  return (
    <nav
      data-site-nav
      aria-label="Huvudmeny"
      className="fixed top-0 left-0 right-0 z-50 bg-[hsl(var(--hero-dark))]"
      style={{ borderBottom: "3px solid hsl(var(--signature))" }}
    >
      {/* Sekundär rad (desktop) */}
      <div className="hidden lg:block border-b border-[hsl(var(--line-dark))] bg-[hsl(var(--hero-dark))]">
        <div className="container mx-auto px-4">
          <div className="flex h-9 items-center justify-end gap-5 text-sm">
            <Link to="/befintlig-kund/" className={utilityLink}>Redan Dynamics-kund?</Link>
            <Link to="/fraga/" className={`inline-flex items-center gap-1.5 ${utilityLink}`}>
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Fråga d365.se
            </Link>
            <Link to="/kunskapscenter" className={utilityLink}>Kunskapscenter</Link>
            <Link to="/miljonfragan/" className={utilityLink}>Miljonfrågan</Link>
            <DropdownMenu>
              <DropdownMenuTrigger onClick={() => track("nav_menu_open", { menu: "Aktuellt" })} className={`inline-flex items-center gap-1 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--signature))] ${utilityLink}`}>
                Aktuellt
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-50 w-[300px] rounded-xl border border-border bg-background p-2 shadow-xl">
                {aktuelltMenu.map((item) => (
                  <DropdownMenuItem key={item.path} asChild>
                    <Link
                      to={item.path}
                      className={`group flex cursor-pointer flex-col !items-start gap-0 rounded-lg text-left px-3 py-2 text-sm leading-snug transition-colors hover:bg-primary/10 focus:bg-primary/10 data-[highlighted]:bg-primary/10 ${
                        item.strong ? "mb-1 border border-primary/30 bg-primary/5 font-semibold text-primary" : "font-medium text-foreground hover:text-primary data-[highlighted]:text-primary"
                      }`}
                    >
                      <span>{item.label}</span>
                      {item.note && <span className="text-xs font-normal text-muted-foreground">{item.note}</span>}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Link to="/kontakt/" className={utilityLink}>Kontakt</Link>
            <Link to="/underlag/" className={utilityLink}>Min plan<PlanCount /></Link>
            <RegionLanguageSwitcher />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between gap-4">
          <Link to="/" className="flex shrink-0 items-center" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>
            <img
              src={companyLogo}
              alt="d365.se - Guide för Dynamics 365"
              className="h-10 lg:h-12 w-auto object-contain relative z-10"
              width="225"
              height="60"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </Link>

          {/* Huvudmeny desktop */}
          <div className="hidden xl:flex items-center gap-3 2xl:gap-6">
            {MENUS.map((m) => (
              <DesktopMenu key={m.label} menu={m} />
            ))}
            <Link
              to="/valjdynamics365partner/"
              data-nav-cta
              className="inline-flex items-center gap-1.5 rounded bg-[hsl(var(--cta-orange))] px-4 py-2 text-sm font-bold text-white hover:bg-[hsl(var(--cta-orange-hover))] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Hitta rätt partner
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Mobil */}
          <div className="flex items-center gap-1 xl:hidden">
          <Sheet>
            <SheetTrigger asChild className="xl:hidden">
              <Button variant="ghost" size="icon" aria-label="Öppna menyn" className="text-white hover:text-[hsl(var(--signature))] hover:bg-transparent">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetTitle className="sr-only">Meny</SheetTitle>
              <div className="flex flex-col gap-3 mt-8 pb-8">
                <SheetClose asChild>
                  <Link
                    to="/valjdynamics365partner/"
                    className="inline-flex w-full items-center justify-center gap-2 rounded bg-[hsl(var(--cta-orange))] px-4 py-3 text-base font-bold text-white hover:bg-[hsl(var(--cta-orange-hover))]"
                  >
                    Hitta rätt partner
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </SheetClose>
                <Accordion type="single" collapsible className="w-full">
                  {MENUS.map((m) => (
                    <MobileGroup key={m.label} menu={m} />
                  ))}
                </Accordion>
                <div className="flex flex-col gap-1 pt-2">
                  <SheetClose asChild><Link to="/befintlig-kund/" className={mobileLink}>Redan Dynamics-kund?</Link></SheetClose>
                  <SheetClose asChild><Link to="/fraga/" className={`inline-flex items-center gap-2 ${mobileLink}`}><Sparkles className="h-4 w-4" aria-hidden="true" />Fråga d365.se</Link></SheetClose>
                  <SheetClose asChild><Link to="/kunskapscenter" className={mobileLink}>Kunskapscenter</Link></SheetClose>
                  <SheetClose asChild><Link to="/miljonfragan/" className={mobileLink}>Miljonfrågan</Link></SheetClose>
                  <Accordion type="single" collapsible className="w-full">
                    <AccordionItem value="aktuellt" className="border-b-0">
                      <AccordionTrigger className="py-1.5 font-bm-body text-base font-medium text-muted-foreground hover:no-underline">Aktuellt</AccordionTrigger>
                      <AccordionContent className="pb-1 pl-3">
                        {aktuelltMenu.map((item) => (
                          <SheetClose asChild key={item.path}>
                            <Link to={item.path} className={`${mobileLink} ${item.strong ? "!text-primary font-semibold" : ""}`}>{item.label}</Link>
                          </SheetClose>
                        ))}
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                  <SheetClose asChild><Link to="/kontakt/" className={mobileLink}>Kontakt</Link></SheetClose>
                  <SheetClose asChild><Link to="/underlag/" className={mobileLink}>Min plan<PlanCount /></Link></SheetClose>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <span className="text-sm font-medium text-muted-foreground">Välj land / språk</span>
                  <RegionLanguageSwitcher />
                </div>
              </div>
            </SheetContent>
          </Sheet>
          </div>
        </div>
      </div>
    </nav>
  );
};

const MobileGroup = ({ menu }: { menu: NavMenu }) => (
  <AccordionItem value={menu.label}>
    <AccordionTrigger className="text-base font-semibold text-foreground hover:no-underline">{menu.label}</AccordionTrigger>
    <AccordionContent>
      {[...menu.groups, ...(menu.footer ? [menu.footer] : [])].map((g, gi) => (
        <div key={gi} className={gi > 0 ? "mt-3" : ""}>
          {g.heading && <p className="mb-1 text-xs font-bold uppercase tracking-wide text-foreground">{g.heading}</p>}
          {g.items.map((item) => (
            <SheetClose asChild key={item.path ?? item.href}>
              <ItemLink item={item} className={`${mobileLink} ${item.strong ? "!text-primary font-semibold" : ""}`} />
            </SheetClose>
          ))}
        </div>
      ))}
    </AccordionContent>
  </AccordionItem>
);

export default Navbar;
