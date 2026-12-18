import { Link, useParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { Calendar, User } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import NotFound from "@/pages/NotFound";
import { DraftNotice, TidsresanAuthorCard, TidsresanBody, TidsresanInterviewBlock } from "@/components/tidsresan/TidsresanParts";
import { TIDSRESAN_CONTENT } from "@/data/tidsresanContent";
import { otherParts, partBySlug, tidsresanPath } from "@/lib/tidsresan";
import { onPreviewHost } from "@/lib/previewHost";

const ORIGIN = "https://d365.se";

export default function TidsresanDel() {
  const { slug } = useParams();
  // Utkast visas bara i förhandsvisningen; på d365.se finns sidan inte.
  const part = partBySlug(slug, onPreviewHost());
  const content = part ? TIDSRESAN_CONTENT[part.slug] : null;
  if (!part || !content) return <NotFound />;

  const draft = part.status !== "published";
  const more = otherParts(part.slug);
  const path = tidsresanPath(part.slug);
  const url = `${ORIGIN}${path}`;
  const share = content.interviews[1].image;
  const imageUrl = `${ORIGIN}${share.url}`;
  const modified = part.updatedAt || part.publishedAt;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: part.heading,
    description: part.description,
    image: imageUrl,
    datePublished: part.publishedAt,
    dateModified: modified,
    inLanguage: "sv-SE",
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    isPartOf: { "@type": "CreativeWorkSeries", name: "Tidsresan", url: `${ORIGIN}/tidsresan/` },
    author: { "@type": "Person", "@id": `${ORIGIN}/om-thomas-laine#thomas-laine`, name: "Thomas Laine", url: `${ORIGIN}/om-thomas-laine` },
    publisher: { "@type": "Organization", name: "d365.se", logo: { "@type": "ImageObject", url: `${ORIGIN}/d365-logo.svg` } },
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={part.title}
        description={part.description}
        canonicalPath={path.replace(/\/$/, "")}
        ogType="article"
        ogImage={imageUrl}
        ogImageWidth={share.width}
        ogImageHeight={share.height}
        ogImageAlt={share.alt}
        articlePublishedTime={part.publishedAt}
        articleModifiedTime={modified}
        articleAuthor="Thomas Laine"
        dateModified={modified}
        noIndex={draft}
        breadcrumbs={[
          { name: "Start", url: `${ORIGIN}/` },
          { name: "Tidsresan", url: `${ORIGIN}/tidsresan/` },
          { name: part.heading, url },
        ]}
      />
      <Helmet>
        <meta name="author" content="Thomas Laine" />
        <script type="application/ld+json">{JSON.stringify(articleSchema)}</script>
      </Helmet>
      <Navbar />
      <main className="nav-offset">
        <article data-article={part.slug} className="container mx-auto max-w-6xl px-4 py-8 sm:py-12">
          {draft && <DraftNotice />}
          <p className="text-sm text-muted-foreground">
            <Link to="/tidsresan/" className="hover:text-primary">Tidsresan</Link> <span aria-hidden="true">/</span> Del {part.number}
          </p>
          <h1 className="mt-3 text-3xl font-bold leading-tight text-foreground sm:text-5xl">{part.heading}</h1>
          <p className="mt-4 max-w-3xl text-lg leading-relaxed text-foreground sm:text-xl">{part.lead}</p>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <User className="h-4 w-4" aria-hidden="true" />
              <span>Av <Link to="/om-thomas-laine/" className="font-medium text-foreground hover:text-primary">Thomas Laine</Link>, Redaktör och affärsrådgivare</span>
            </span>
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              Publicerad <time dateTime={part.publishedAt}>{part.publishedAt}</time>
            </span>
          </div>

          <div className="mx-auto max-w-3xl">
            <div className="mt-8 space-y-6">
              {content.interviews.map((interview, i) => (
                <TidsresanInterviewBlock key={interview.heading} interview={interview} eager={i === 0} position={i + 1} />
              ))}
            </div>

            <div className="mt-10">
              <TidsresanBody blocks={content.body} statusDate={content.statusDate} />
            </div>
            {more.length > 0 && (
              <section className="mt-10" aria-labelledby="tidsresan-fler-delar">
                <h2 id="tidsresan-fler-delar" className="text-2xl font-bold leading-tight text-foreground sm:text-3xl">Fler delar i serien</h2>
                <ul className="mt-4 space-y-3 text-base sm:text-lg">
                  {more.map((p) => (
                    <li key={p.slug}>
                      <span className="text-muted-foreground">Del {p.number}: </span>
                      <Link to={tidsresanPath(p.slug)} className="font-medium text-primary underline underline-offset-4 hover:no-underline">{p.heading}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <TidsresanAuthorCard />
          </div>
        </article>
      </main>
      <Footer />
    </div>
  );
}
