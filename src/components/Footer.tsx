import { Link } from "react-router-dom";
import { ORGANIZATION } from "@/data/organization";
import GlobalNextStepFallback from "@/components/nextsteps/GlobalNextStepFallback";
import ContentInvite from "@/components/ContentInvite";
import NewsletterSignup from "@/components/NewsletterSignup";
import { useLocation } from "react-router-dom";

const siteLogo = "/d365-logo.svg";

const Footer = () => {
  const { pathname } = useLocation();
  const inviteAboveList = /^\/(?:partners|alla-d365-partners)\/?$/i.test(pathname);
  return (
    <>
    {!inviteAboveList && <ContentInvite />}
    <GlobalNextStepFallback />
    <NewsletterSignup placement="footer" />
    <footer
      className="bg-[hsl(var(--hero-dark))] py-12 text-[hsl(var(--muted-dark))]"
      style={{ borderTop: "3px solid hsl(var(--signature))" }}
    >
      <div className="container mx-auto px-4">
        {/* Trust-modulen "Så fungerar d365.se" ligger längst ned på de sidor som
            använder den, direkt ovanför footern. Duplicera den inte i footern. */}


        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-x-8 gap-y-8 items-start mb-8">


          {/* Column 2: ERP */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">Affärssystem (ERP)</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/affarssystem/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Affärssystem & ERP – guide</Link></li>
              <li><Link to="/affarssystem/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Business Central vs F&SCM</Link></li>
              <li><Link to="/businesscentral/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Business Central</Link></li>
              <li><Link to="/nav-till-business-central/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">NAV till Business Central – testet</Link></li>
              <li><Link to="/befintlig-kund/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Redan Dynamics-kund</Link></li>
              <li><Link to="/finance-supply-chain/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Finance & Supply Chain Management (F&O)</Link></li>
              <li><Link to="/business-central-partners-sverige/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Business Central-partners</Link></li>
              <li><Link to="/finance-supply-chain-partners-sverige/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Finance & Supply Chain Management (F&O)-partners</Link></li>
              <li><Link to="/d365projectoperations/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Project Operations</Link></li>
              <li><Link to="/d365commerce/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Commerce</Link></li>
              <li><Link to="/d365humanresources/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Human Resources</Link></li>
              <li><Link to="/ERPbehovsanalys/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">ERP Behovsanalys</Link></li>
            </ul>
          </div>

          {/* Column 3: CRM / Marknad & Sälj */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">CRM / Marknad & Sälj</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/crm/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">CRM Översikt</Link></li>
              <li><Link to="/d365sales/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Sales</Link></li>
              <li><Link to="/d365marketing/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Customer Insights</Link></li>
              <li><Link to="/dynamics-365-crm-partners-sverige/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 CRM-partners</Link></li>
              <li><Link to="/kundservicesystem/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Välja kundservicesystem</Link></li>
              <li><Link to="/faltservicesystem/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Välja fältservicesystem</Link></li>
              <li><Link to="/CRMbehovsanalys/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Behovsanalys Sälj & Marknad</Link></li>
            </ul>
          </div>

          {/* Column 4: Kundservice */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">CRM / Kundservice</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/d365customerservice/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Customer Service</Link></li>
              <li><Link to="/d365fieldservice/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Field Service</Link></li>
              <li><Link to="/d365contactcenter/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 Contact Center</Link></li>
              <li><Link to="/kundservice-behovsanalys/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Behovsanalys Kundservice</Link></li>
            </ul>
          </div>

          {/* Column 5: Kunskapscenter */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">Kunskapscenter</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/kunskapscenter/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Kunskapscenter (Q&A & fördjupningar)</Link></li>
              <li><Link to="/d365-inside/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Videointervjuer: d365.se INSIDE</Link></li>
              <li><Link to="/events/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Events & Webinars</Link></li>
              <li><Link to="/kravspecifikation/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Kravspecifikationer</Link></li>
              <li><Link to="/guider/dynamics-365-support-forvaltning/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Support och förvaltning</Link></li>
              <li><Link to="/qa/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Vanliga frågor</Link></li>
              <li><Link to="/branscher/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Hitta din bransch</Link></li>
              <li><Link to="/valjdynamics365partner/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Hitta rätt partner</Link></li>
              <li><Link to="/alla-d365-partners/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Alla D365-partners</Link></li>
              <li><Link to="/partners-per-bransch/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Partners per bransch</Link></li>
              <li><Link to="/partners-sitemap/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Partners-sitemap</Link></li>
              <li><Link to="/dynamics-365-partners-in-sweden/" hrefLang="en" lang="en" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics{"\u00A0"}365 Partners in Sweden (English)</Link></li>
            </ul>
          </div>

          {/* Column 5: AI & Partner */}
          <div>
            <h2 className="text-base font-semibold text-white mb-4">AI & Partner</h2>
            <ul className="space-y-2 text-sm">
              <li><Link to="/copilot/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Microsoft Copilot</Link></li>
              <li><Link to="/agents/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Microsoft Agenter</Link></li>
              <li><Link to="/aioversikt/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">AI Översikt</Link></li>
              <li><Link to="/ai-readiness/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">AI Readiness Assessment</Link></li>
              <li><Link to="/valjdynamics365partner/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Hitta rätt partner</Link></li>
              <li><Link to="/jamfor-partners/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Jämför Partners</Link></li>
              <li><Link to="/dynamics-365-ai-copilot-partners-sverige/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Dynamics 365 AI- & Copilot-partners</Link></li>
              <li><Link to="/partnernytt/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Partnernytt</Link></li>
              <li><Link to="/branscher/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Branschlösningar</Link></li>
              <li><Link to="/om-oss/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Om oss</Link></li>
              <li><Link to="/kontakt/" className="text-[hsl(var(--muted-dark))] hover:text-white transition-colors">Kontakta oss</Link></li>
            </ul>
          </div>
        </div>

        {/* Juridiska förbehåll & disclaimers – "Om d365.se"-rubriken ligger redan högst upp i footern. */}
        <div className="border-t border-[hsl(var(--line-dark))] pt-6 mb-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-white mb-2">
            Företagsinformation
          </h2>
          <p className="text-xs text-[hsl(var(--muted-dark))] max-w-4xl mb-4 leading-relaxed">
            {ORGANIZATION.name} drivs av {ORGANIZATION.legalName}
            {ORGANIZATION.organizationNumber ? `, org.nr ${ORGANIZATION.organizationNumber}` : ""}
            {ORGANIZATION.vatNumber ? `, momsreg.nr ${ORGANIZATION.vatNumber}` : ""}
            {ORGANIZATION.postalAddress ? `. Postadress: ${ORGANIZATION.postalAddress}` : ""}.
            {" "}E-post:{" "}
            <a href={`mailto:${ORGANIZATION.email}`} className="hover:text-white transition-colors">
              {ORGANIZATION.email}
            </a>
            . Telefon:{" "}
            <a href={`tel:${ORGANIZATION.telephoneE164}`} className="hover:text-white transition-colors">
              {ORGANIZATION.telephoneDisplay}
            </a>
            .
          </p>
          <p className="text-xs text-[hsl(var(--muted-dark))] italic max-w-4xl mb-2">
            d365.se är fristående från Microsoft Corporation. Vi är inte anslutna till, sponsrade av eller godkända av Microsoft. Dynamics 365, Business Central och andra Microsoft-produktnamn är varumärken som tillhör Microsoft.
          </p>
          <p className="text-xs text-[hsl(var(--muted-dark))] italic max-w-4xl">
            Disclaimer: Information på denna hemsida har ambitionen att ge en rättvisande bild av marknaden, men utvecklingen går fort och därför är det alltid en god idé att kontrollera senaste nytt i detaljerna.
          </p>
        </div>

        <div className="border-t border-[hsl(var(--line-dark))] pt-8 text-center text-[hsl(var(--muted-dark))]">
          <img src={siteLogo} alt="d365.se – köparguide för Microsoft Dynamics 365" width="194" height="40" loading="lazy" decoding="async" className="h-10 w-auto mx-auto mb-4 brightness-0 invert" />
          <p className="mb-2 text-white">
            © {new Date().getFullYear()} {ORGANIZATION.name} – drivs av {ORGANIZATION.legalName}
          </p>
          <p className="text-sm mb-1">
            Microsoft Business Applications Evangelister
          </p>
          <p className="text-sm mb-3">
            <a href={`mailto:${ORGANIZATION.email}`} className="hover:text-white transition-colors">{ORGANIZATION.email}</a>
            <span className="mx-2 text-[hsl(var(--line-dark))]">|</span>
            <a href={`tel:${ORGANIZATION.telephoneE164}`} className="hover:text-white transition-colors">{ORGANIZATION.telephoneDisplay}</a>
          </p>
          <div className="flex justify-center gap-4 text-sm mb-4 flex-wrap">
            <Link to="/dataskydd/" className="hover:text-white transition-colors">
              Dataskyddspolicy
            </Link>
            <span className="text-[hsl(var(--line-dark))]">|</span>
            <Link to="/agande-och-intressen/" className="hover:text-white transition-colors">
              Så fungerar partnersamarbetet
            </Link>
            <span className="text-[hsl(var(--line-dark))]">|</span>
            <a
              href="https://fpaa.se"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              FPAA – finansiell planering & analys
            </a>
            <span className="text-[hsl(var(--line-dark))]">|</span>
            <Link to="/friskrivning/" className="hover:text-white transition-colors">
              Friskrivning
            </Link>
            <span className="text-[hsl(var(--line-dark))]">|</span>
            <Link to="/lankar-till-d365/" className="hover:text-white transition-colors">
              Länkar till d365.se
            </Link>
            <span className="text-[hsl(var(--line-dark))]">|</span>
            <button
              onClick={() => window.dispatchEvent(new Event('open-cookie-settings'))}
              className="hover:text-white transition-colors"
            >
              Cookieinställningar
            </button>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
};

export default Footer;
