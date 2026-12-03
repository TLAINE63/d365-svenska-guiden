import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEOHead from "@/components/SEOHead";
import { BreadcrumbSchema } from "@/components/StructuredData";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import D365InsideSection from "@/components/D365InsideSection";

const TITLE = "d365.se INSIDE: videointervjuer med Dynamics\u00A0365-partners";
const DESCRIPTION =
  "Thomas Laine intervjuar partners och experter i Dynamics\u00A0365-ekosystemet om vad köpare bör ha klart före projektstart och efter go-live. Se alla avsnitt.";

/** Samlingssida för intervjuserien d365.se INSIDE. */
const D365Inside = () => (
  <>
    <SEOHead title={TITLE} description={DESCRIPTION} canonicalPath="/d365-inside" />
    <BreadcrumbSchema
      items={[
        { name: "Hem", url: "/" },
        { name: "d365.se INSIDE", url: "/d365-inside" },
      ]}
    />
    <Navbar />
    <main className="min-h-screen bg-background pt-24 lg:pt-32 pb-16">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight">
            d365.se INSIDE: videointervjuer med Dynamics&nbsp;365-partners
          </h1>
          <p className="mt-3 text-muted-foreground leading-relaxed">
            I d365.se INSIDE möter Thomas Laine partners och experter i Dynamics&nbsp;365-ekosystemet.
            Samtalen handlar om det köpare brukar undra över: vad som bör vara klart före projektstart,
            vad som brukar underskattas och vad som händer efter go-live.
          </p>
        </div>

        <D365InsideSection className="mt-8" showAllLink={false} />

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <section aria-labelledby="inside-kopare" className="rounded-xl border border-border bg-card p-6">
            <h2 id="inside-kopare" className="text-xl font-bold">Så använder ni intervjuerna som köpare</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Intervjuerna visar hur en partner resonerar kring projekt, arbetssätt och förvaltning. Det
              är svårt att utläsa ur ett offertsvar. Varje avsnitt har en artikel med de viktigaste
              frågorna från samtalet och en länk till partnerns profil.
            </p>
            <Link
              to="/valjdynamics365partner/"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground underline underline-offset-4"
            >
              Hitta relevanta partners <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
          <section aria-labelledby="inside-partner" className="rounded-xl border border-border bg-card p-6">
            <h2 id="inside-partner" className="text-xl font-bold">För partners: medverka i ett avsnitt</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Intervjun publiceras på d365.se, på er partnerprofil och på YouTube, med sammanfattning och
              expertcitat. Det redaktionella ansvaret ligger hos d365.se. INSIDE är ett tillval för
              Premiumpartners.
            </p>
            <Link
              to="/partnerprogram/#inside"
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground underline underline-offset-4"
            >
              Läs mer i Partnerprogram <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </div>
    </main>
    <Footer />
  </>
);

export default D365Inside;
