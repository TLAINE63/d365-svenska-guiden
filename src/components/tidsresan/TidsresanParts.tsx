import { Link } from "react-router-dom";
import { nowrapBrand } from "@/lib/nowrapBrand";
import type { TidsresanBlock, TidsresanInterview } from "@/data/tidsresanContent";

export const FICTION_LABEL = "Fiktiv intervju, AI-genererad bild";

/** En intervju: etikett, rubrik, bild, bildtext, frågor i fetstil och svar som vanlig text. */
export function TidsresanInterviewBlock({ interview, eager }: { interview: TidsresanInterview; eager: boolean }) {
  const { image } = interview;
  return (
    <section className="bg-secondary px-4 py-8 sm:px-8 sm:py-10">
      <p className="text-xs font-bold uppercase tracking-wider text-primary sm:text-sm">
        {interview.dateLabel} <span aria-hidden="true">|</span> {FICTION_LABEL}
      </p>
      <h2 className="mt-3 text-2xl font-bold leading-tight text-foreground sm:text-3xl">{interview.heading}</h2>
      <figure className="mt-5">
        <img
          src={image.url}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading={eager ? "eager" : "lazy"}
          {...(eager ? { fetchpriority: "high" } : {})}
          decoding="async"
          className="h-auto w-full"
        />
        <figcaption className="mt-2 text-sm text-muted-foreground">{interview.caption}</figcaption>
      </figure>
      <p className="mt-5 text-base leading-relaxed text-foreground sm:text-lg">
        <strong>{interview.place}</strong> {interview.intro}
      </p>
      <div className="mt-4 space-y-3 text-base leading-relaxed text-foreground sm:text-lg">
        {interview.qa.map((row) => (
          <div key={row.q}>
            <p><strong>{row.q}</strong></p>
            <p>{row.a}</p>
          </div>
        ))}
      </div>
      <p className="mt-6 text-base italic text-foreground sm:text-lg">
        <strong>Vår bedömning:</strong> {interview.verdict}
      </p>
    </section>
  );
}

const linkClass = "font-medium text-primary underline underline-offset-4 hover:no-underline";

export function TidsresanBody({ blocks }: { blocks: TidsresanBlock[] }) {
  return (
    <div className="space-y-5 text-base leading-relaxed text-foreground sm:text-lg">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i} className="!mt-10 text-2xl font-bold leading-tight sm:text-3xl">{b.text}</h2>;
          case "p":
            return <p key={i}>{nowrapBrand(b.text)}</p>;
          case "ul":
            return <ul key={i} className="list-disc space-y-2 pl-6">{b.items.map((t) => <li key={t}>{nowrapBrand(t)}</li>)}</ul>;
          case "ol":
            return <ol key={i} className="list-decimal space-y-2 pl-6">{b.items.map((t) => <li key={t}>{t}</li>)}</ol>;
          case "quote":
            return <blockquote key={i} className="border-l-4 border-primary bg-secondary px-5 py-4 font-medium">{b.text}</blockquote>;
          case "links":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6">
                {b.items.map((l) => (
                  <li key={l.href}>
                    {l.href.startsWith("/")
                      ? <Link to={l.href} className={linkClass}>{nowrapBrand(l.label)}</Link>
                      : <a href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>{l.label}</a>}
                  </li>
                ))}
              </ul>
            );
        }
      })}
    </div>
  );
}

/** Samma författarpresentation som på övriga artiklar. */
export function TidsresanAuthorCard() {
  return (
    <div className="mt-10 rounded border border-border bg-card p-6">
      <p className="mb-2 text-xs uppercase tracking-wider text-muted-foreground">Om författaren</p>
      <p className="text-lg font-semibold text-foreground">Thomas Laine</p>
      <p className="mt-1 text-sm text-muted-foreground">Redaktör och affärsrådgivare</p>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
        Thomas Laine arbetar med både CRM och ERP, med särskilt fokus på {nowrapBrand("Microsoft Dynamics 365")}, och har över 30 års erfarenhet i branschen. Artiklarna publiceras via d365.se, en kunskapsplattform om ERP, CRM och partnerval.
      </p>
      <Link to="/om-thomas-laine/" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">Mer om Thomas Laine</Link>
    </div>
  );
}

export function DraftNotice() {
  return (
    <p role="status" className="mb-6 rounded border border-primary/40 bg-secondary px-4 py-3 text-sm font-medium text-foreground">
      Utkast. Sidan syns bara här i förhandsvisningen, inte på d365.se.
    </p>
  );
}
