import { Link } from "react-router-dom";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import { DraftNotice, FICTION_LABEL } from "@/components/tidsresan/TidsresanParts";
import { TIDSRESAN_CONTENT } from "@/data/tidsresanContent";
import { TIDSRESAN_PARTS, TIDSRESAN_SERIES, cardSentence, isSeriesPublic, publishedParts, tidsresanPath } from "@/lib/tidsresan";
import { onPreviewHost } from "@/lib/previewHost";

const ORIGIN = "https://d365.se";

export default function Tidsresan() {
  const preview = onPreviewHost();
  const open = isSeriesPublic();
  // Samlingssidan finns publikt först när en del är publicerad; förhandsvisningen visar även utkast.
  if (!open && !preview) return <NotFound />;
  const parts = open ? publishedParts() : [...TIDSRESAN_PARTS].sort((a, b) => b.number - a.number);
  const latest = parts[0] ? TIDSRESAN_CONTENT[parts[0].slug]?.interviews[1].image : undefined;

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={TIDSRESAN_SERIES.title}
        description={TIDSRESAN_SERIES.description}
        canonicalPath="/tidsresan"
        noIndex={!open}
        {...(latest ? { ogImage: `${ORIGIN}${latest.url}`, ogImageWidth: latest.width, ogImageHeight: latest.height, ogImageAlt: latest.alt } : {})}
        {...(parts[0] ? { dateModified: parts[0].updatedAt || parts[0].publishedAt } : {})}
        breadcrumbs={[
          { name: "Start", url: `${ORIGIN}/` },
          { name: "Tidsresan", url: `${ORIGIN}/tidsresan/` },
        ]}
      />
      <Navbar />
      <main className="nav-offset">
        <div className="container mx-auto max-w-6xl px-4 py-8 sm:py-12">
          {!open && <DraftNotice />}
          <h1 className="text-4xl font-bold leading-tight text-foreground sm:text-5xl">{TIDSRESAN_SERIES.heading}</h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-foreground sm:text-xl">{TIDSRESAN_SERIES.lead}</p>

          <ul className="mt-10 grid gap-8 sm:grid-cols-2">
            {parts.map((part) => {
              const image = TIDSRESAN_CONTENT[part.slug]?.interviews[1].image;
              return (
                <li key={part.slug}>
                  <Link to={tidsresanPath(part.slug)} className="group block h-full bg-secondary">
                    {image && (
                      <img src={image.url} alt={image.alt} width={image.width} height={image.height} decoding="async" className="aspect-[1600/846] h-auto w-full object-cover" />
                    )}
                    <div className="p-5">
                      <p className="text-xs font-bold uppercase tracking-wider text-primary">
                        Del {part.number} <span aria-hidden="true">|</span> {FICTION_LABEL}
                      </p>
                      <h2 className="mt-2 text-2xl font-bold leading-tight text-foreground group-hover:underline">{part.heading}</h2>
                      <p className="mt-2 text-base leading-relaxed text-foreground">{cardSentence(part.description)}</p>
                      <p className="mt-3 text-sm text-muted-foreground">
                        <time dateTime={part.publishedAt}>{part.publishedAt}</time>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </main>
      <Footer />
    </div>
  );
}
