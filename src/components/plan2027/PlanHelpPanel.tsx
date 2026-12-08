import { useState } from "react";
import { Button } from "@/components/ui/button";
import PlanContactDialog, { type PlanContactMode } from "@/components/plan/PlanContactDialog";
import { useShortlist } from "@/contexts/ShortlistContext";
import { PLAN_CONTACT_LABEL, usePlanMeta } from "@/lib/d365Plan";

/** Hjälp och kontakt i översikten. Samma två befintliga flöden som tidigare: rådgivning från d365.se och förfrågan till kortlistans partners. */
export default function PlanHelpPanel() {
  const meta = usePlanMeta();
  const { items } = useShortlist();
  const [contact, setContact] = useState<PlanContactMode | null>(null);
  const contacts = meta.contacts || [];
  return (
    <section aria-labelledby="plan-help" className={`rounded-xl bg-muted/70 p-5 sm:p-6 ${contacts.length ? "" : "print:hidden"}`} data-plan-help>
      <h2 id="plan-help" className="text-lg font-semibold text-foreground">Ta nästa steg när ni är redo</h2>
      <p className="mt-1 max-w-3xl text-sm text-muted-foreground">Ni bestämmer själva vilka som får ert underlag. Inget skickas till någon partner utan ert godkännande och planen behöver inte vara komplett.</p>
      {contacts.length > 0 && <ul aria-label="Kontaktstatus" className="mt-3 space-y-1 text-sm">
        {contacts.map((c, i) => <li key={i}><span className="text-accent" aria-hidden="true">✓</span> {PLAN_CONTACT_LABEL[c.type]}{c.partners.length ? `: ${c.partners.join(", ")}` : ""} <span className="text-xs text-muted-foreground">{c.date}</span></li>)}
        <li className="text-xs text-muted-foreground">Skickad betyder inte att dialogen är bekräftad. Partnern eller d365.se hör av sig till er.</li>
      </ul>}
      <div className="mt-4 flex flex-wrap gap-3 print:hidden">
        <Button variant="outline" className="bg-card" onClick={() => setContact("advisory")}>Få hjälp med nästa steg</Button>
        {items.length > 0 && <Button variant="outline" className="bg-card" onClick={() => setContact("partners")}>Kontakta mina valda partners</Button>}
      </div>
      {contact && <PlanContactDialog mode={contact} onClose={() => setContact(null)} />}
    </section>
  );
}
