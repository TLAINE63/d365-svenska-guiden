import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import AktuelltCard from "@/components/aktuellt/AktuelltCard";
import { usePublishedAktuellt } from "@/hooks/useAktuellt";
import { isOwnLinkedInQuickPost } from "@/lib/aktuellt";
import { ORGANIZATION } from "@/data/organization";

/**
 * Startsidan: Thomas Laines egna LinkedIn-inlägg som är publicerade under Aktuellt.
 * Korten går till sajtens artikel, aldrig till LinkedIn. Visas bara när det finns inlägg.
 */
export default function HomeOwnPostsSection() {
  const { data } = usePublishedAktuellt();
  const posts = (data ?? []).filter(isOwnLinkedInQuickPost).slice(0, 3);
  if (!posts.length) return null;

  return (
    <section aria-labelledby="egna-inlagg-rubrik" className="section-divider py-14 sm:py-20 bg-background border-b border-border">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-3xl mb-8">
          <h2 id="egna-inlagg-rubrik" className="text-2xl sm:text-3xl md:text-[34px] font-bold text-foreground tracking-tight mb-3 leading-tight">
            Senaste inläggen från {ORGANIZATION.advisors[0].name}
          </h2>
          <p className="text-muted-foreground">
            Egna reflektioner om CRM- och affärssystem (ERP), AI och beslutsstöd. Läs hela inlägget här på d365.se.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((item) => (
            <AktuelltCard key={item.id} item={item} clickSource="home" />
          ))}
        </div>
        <div className="mt-8">
          <Button asChild variant="outline">
            <Link to="/aktuellt/" className="inline-flex items-center gap-1">
              Allt under Aktuellt <ArrowRight className="w-4 h-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
