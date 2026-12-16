import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorArticle } from "@/hooks/useEditorArticle";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { resolveEditorialImage, articleImageInput, editorialImageOnError } from "@/lib/editorialImage";

export default function HomeFeaturedArticle() {
  const { data: article } = useEditorArticle("dynamics-365-ai-agenter-2027", true);
  // Never promote an unavailable or unpublished article with a dead link.
  if (!article) return null;
  const path = `/artiklar/${article.slug}/`;
  return <section aria-labelledby="home-featured-article" className="border-b border-border bg-secondary py-7 sm:py-9">
    <div className="container mx-auto grid max-w-6xl items-center gap-6 px-4 sm:px-6 md:grid-cols-2 lg:gap-10">
      {<Link to={path} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-md">
        <img src={resolveEditorialImage(articleImageInput(article)).src} onError={editorialImageOnError(articleImageInput(article))} alt="" width={1600} height={900} loading="lazy" className="aspect-video w-full object-cover" />
      </Link>}
      <div className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="font-semibold uppercase tracking-wide text-primary">I fokus · Redaktionell analys</span>
          {article.published_at && <time className="text-muted-foreground" dateTime={article.published_at.slice(0, 10)}>{article.published_at.slice(0, 10)}</time>}
          {article.reading_time_minutes && <span className="text-muted-foreground">{article.reading_time_minutes} min läsning</span>}
        </div>
        <h2 id="home-featured-article" className="text-2xl font-bold leading-tight sm:text-3xl"><Link to={path} className="hover:text-primary">{nowrapBrand(article.title)}</Link></h2>
        {article.description && <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{nowrapBrand(article.description)}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button asChild><Link to={path}>Läs analysen<ArrowRight className="h-4 w-4" /></Link></Button>
          <Button asChild variant="link" className="px-0"><Link to="/kostnad/#agentkostnad">Beräkna agentkostnad<ArrowRight className="h-4 w-4" /></Link></Button>
        </div>
      </div>
    </div>
  </section>;
}