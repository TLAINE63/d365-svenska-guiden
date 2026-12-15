import { useEffect, useRef, type MouseEvent as ReactMouseEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { safeDecode } from "@/lib/safeDecode";

type ProgramNavigationProps = {
  audience: "partners" | "isv";
  action?: ReactNode;
  sections: readonly { id: string; label: string }[];
};

/** Programmenyn ligger alltid först på sidan, direkt under sajtmenyn (egen marginal = menyhöjden). */
/** Rullar så att avsnittets rubrik hamnar med luft under sajtmenyn och programmenyn. */
function scrollToSection(id: string, bar: HTMLElement | null, smooth: boolean) {
  const target = document.getElementById(id);
  if (!target) return;
  if (target instanceof HTMLDetailsElement) target.open = true;
  const heading = target.querySelector("p, h2, h3, summary") ?? target;
  const stickyTop = bar ? parseFloat(getComputedStyle(bar).top) || 0 : 0;
  const offset = stickyTop + (bar?.offsetHeight ?? 0) + 32;
  const top = heading.getBoundingClientRect().top + window.scrollY - offset;
  window.scrollTo({ top: Math.max(0, top), behavior: smooth ? "smooth" : "auto" });
}

export default function ProgramNavigation({ audience, sections, action }: ProgramNavigationProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const scrollActiveProgramToTop = (event: ReactMouseEvent<HTMLAnchorElement>, target: ProgramNavigationProps["audience"]) => {
    if (audience !== target || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  useEffect(() => {
    const id = safeDecode(window.location.hash.slice(1));
    if (!id || !sections.some((s) => s.id === id)) return;
    const t = window.setTimeout(() => scrollToSection(id, barRef.current, false), 100);
    return () => window.clearTimeout(t);
  }, [sections]);

  // Även andra länkar på sidan (t.ex. "Se prislistan") ska landa under menyerna.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.("a[href^='#']");
      if (!a || barRef.current?.contains(a)) return;
      const id = safeDecode((a.getAttribute("href") ?? "").slice(1));
      if (!sections.some((s) => s.id === id)) return;
      e.preventDefault();
      window.history.replaceState(null, "", `#${id}`);
      scrollToSection(id, barRef.current, true);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [sections]);

  return (
    <div ref={barRef} className="relative mt-[var(--site-nav-h)] lg:sticky lg:top-[var(--site-nav-h)] z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="container mx-auto max-w-6xl px-4 sm:px-6">
        <nav aria-label="Välj program" className="flex flex-wrap items-center gap-2 border-b border-border py-2">
          <Button asChild variant={audience === "partners" ? "default" : "outline"}>
            <Link to="/partnerprogram/" onClick={(event) => scrollActiveProgramToTop(event, "partners")} aria-current={audience === "partners" ? "page" : undefined}>Dynamics&nbsp;365-partners</Link>
          </Button>
          <Button asChild variant={audience === "isv" ? "default" : "outline"}>
            <Link to="/isvprogram/" onClick={(event) => scrollActiveProgramToTop(event, "isv")} aria-current={audience === "isv" ? "page" : undefined}>ISV-leverantörer</Link>
          </Button>
          {action}
        </nav>
        <nav aria-label={audience === "partners" ? "Partnerprogrammets avsnitt" : "ISV-programmets avsnitt"} className="-mx-4 flex gap-1 overflow-x-auto whitespace-nowrap px-4 py-1.5 sm:mx-0 sm:px-0 lg:flex-wrap">
          {sections.map((section) => (
            <Button key={section.id} asChild variant="ghost" size="sm" className="shrink-0">
              <a href={`#${section.id}`} onClick={(e) => {
                e.preventDefault();
                window.history.replaceState(null, "", `#${section.id}`);
                scrollToSection(section.id, barRef.current, true);
              }}>{section.label}</a>
            </Button>
          ))}
        </nav>
      </div>
    </div>
  );
}