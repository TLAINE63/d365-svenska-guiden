import { Fragment, type ReactNode } from "react";

/**
 * Varumärkesnamnen "Dynamics 365" och "Microsoft Dynamics 365" får aldrig
 * radbrytas. Hjälparen delar upp en textsträng och lindar träffarna i
 * whitespace-nowrap utan att ändra innehållet.
 */
const BRAND_RE = /(Microsoft Dynamics 365|Dynamics 365 Finance & Supply Chain Management|Dynamics 365 Finance & Supply Chain|Dynamics 365 F&SCM|Dynamics 365 Customer Insights|Dynamics 365 Customer Service|Dynamics 365 Field Service|Dynamics 365 Contact Center|Dynamics 365 Sales|Dynamics 365|Business Central)/g;
const TRAIL_RE = /^[,.:;!?)]+/;
const BRANDS = new Set(["Microsoft Dynamics 365","Dynamics 365 Finance & Supply Chain Management","Dynamics 365 Finance & Supply Chain","Dynamics 365 F&SCM","Dynamics 365 Customer Insights","Dynamics 365 Customer Service","Dynamics 365 Field Service","Dynamics 365 Contact Center","Dynamics 365 Sales","Dynamics 365","Business Central"]);

export function nowrapBrand(text: string): ReactNode {
  const parts = text.split(BRAND_RE);
  // Skiljetecken direkt efter namnet följer med i samma spann, så att ett komma eller en punkt aldrig hamnar ensamt på nästa rad.
  const trail = (next?: string) => next?.match(TRAIL_RE)?.[0] ?? "";
  return <span>{parts.map((part, i) =>
    BRANDS.has(part) ? (
      <span key={i} className="whitespace-nowrap">
        {part}{trail(parts[i + 1])}
      </span>
    ) : (
      <Fragment key={i}>{i > 0 && BRANDS.has(parts[i - 1]) ? part.replace(TRAIL_RE, "") : part}</Fragment>
    )
  )}</span>;
}
