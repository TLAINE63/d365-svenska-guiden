import { Link } from "react-router-dom";
import { nowrapBrand } from "@/lib/nowrapBrand";
import { leftColumnCount } from "@/lib/tidsresan";
import type { TidsresanBlock, TidsresanInterview } from "@/data/tidsresanContent";

export const FICTION_LABEL = "Fiktiv intervju, AI-genererad bild";

/** Tidningssida med riktig text; spalterna staplas i samma läsordning på mobil. */
export function TidsresanInterviewBlock({ interview, eager, position }: { interview: TidsresanInterview; eager: boolean; position: number }) {
  const { image } = interview;
  const left = leftColumnCount(interview.qa.length);
  return (
    <section className="tidsresan-newspaper" aria-labelledby={`tidsresan-interview-${position}`}>
      <div className="tidsresan-masthead">
        <p className="tidsresan-name">Tidsresan</p>
        <p className="tidsresan-date">{interview.dateLabel}</p>
      </div>
      <div className="tidsresan-edition">
        <p>{FICTION_LABEL}</p>
        <span aria-label={`Intervju ${position} av 3`}>{position}/3</span>
      </div>
      <h2 id={`tidsresan-interview-${position}`} className="tidsresan-headline">{interview.heading}</h2>
      <figure className="tidsresan-figure">
        <img
          src={image.url}
          alt={image.alt}
          width={image.width}
          height={image.height}
          loading={eager ? "eager" : "lazy"}
          {...(eager ? { fetchpriority: "high" } : {})}
          decoding="async"
          className="h-auto w-full border border-foreground/70"
        />
        <figcaption className="mt-1 text-sm leading-snug text-muted-foreground">{interview.caption}</figcaption>
      </figure>
      <div className="tidsresan-columns">
        {[interview.qa.slice(0, left), interview.qa.slice(left)].map((rows, column) => (
          <div key={column} className="tidsresan-column">
            {column === 0 && <p><strong>{interview.place}</strong> {interview.intro}</p>}
            {rows.map((row) => (
              <div key={row.q} className="tidsresan-qa">
                <p><strong>{row.q}</strong></p>
                <p>{row.a}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
      <p className="tidsresan-verdict">
        <strong>Vår bedömning:</strong> {interview.verdict}
      </p>
      <div className="tidsresan-imprint">
        <span className="tidsresan-sender"><strong>d365</strong>.se</span>
        <span>{position === 1 ? "Från 2006 till idag" : position === 2 ? "En möjlig framtid" : "Vad som går redan idag"}</span>
      </div>
    </section>
  );
}

const linkClass = "font-medium text-primary underline underline-offset-4 hover:no-underline";

export function TidsresanBody({ blocks, statusDate = "" }: { blocks: TidsresanBlock[]; statusDate?: string }) {
  const dated = (text: string) => nowrapBrand(text.split("{statusDate}").join(statusDate));
  const statusLabel = `Läget i ${statusDate}`;
  return (
    <div className="space-y-5 text-base leading-relaxed text-foreground sm:text-lg">
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return <h2 key={i} className="!mt-10 text-2xl font-bold leading-tight sm:text-3xl">{b.text}</h2>;
          case "h3":
            return <h3 key={i} className="!mt-8 text-xl font-bold leading-snug sm:text-2xl">{b.text}</h3>;
          case "p":
            return <p key={i}>{dated(b.text)}</p>;
          case "status":
            return <p key={i}><strong className="font-semibold">{statusLabel}:</strong> {dated(b.text)}</p>;
          case "statusBox":
            return (
              <aside key={i} aria-label={statusLabel} className="border-l-4 border-primary bg-secondary px-5 py-4">
                <p className="font-semibold">{statusLabel}</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">{b.items.map((t) => <li key={t}>{dated(t)}</li>)}</ul>
              </aside>
            );
          case "box":
            return (
              <aside key={i} aria-label={b.title} className="border-l-4 border-primary bg-secondary px-5 py-4">
                <p className="font-semibold">{b.title}</p>
                <ul className="mt-2 list-disc space-y-2 pl-5">{b.items.map((t) => <li key={t}>{nowrapBrand(t)}</li>)}</ul>
              </aside>
            );
          case "questionLinks":
            return (
              <ul key={i} className="list-disc space-y-2 pl-6">
                {b.items.map((q) => (
                  <li key={q.href}>{q.text} <Link to={q.href} className={linkClass}>{q.label}</Link></li>
                ))}
              </ul>
            );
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
