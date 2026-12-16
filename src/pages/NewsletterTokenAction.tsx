import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SEOHead from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function NewsletterTokenAction({ mode }: { mode: "confirm" | "unsubscribe" }) {
  const [params] = useSearchParams();
  const [status, setStatus] = useState<"loading" | "done" | "error" | "request" | "ask">("loading");
  const confirm = mode === "confirm";
  const testMode = !confirm && params.get("test") === "1";
  const [optout, setOptout] = useState(false);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [email, setEmail] = useState("");
  const [requestState, setRequestState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  async function requestLink(event: React.FormEvent) {
    event.preventDefault();
    setRequestState("sending");
    const { data, error } = await supabase.functions.invoke("newsletter-unsubscribe", { body: { action: "request-link", email } });
    setRequestState(error || !data?.ok ? "error" : "sent");
  }
  async function saveOptout() {
    setSaved("saving");
    const { error } = await supabase.functions.invoke("newsletter-unsubscribe", { body: { token: params.get("t") || "", optout: true } });
    setSaved(error ? "error" : "saved");
  }
  useEffect(() => {
    if (testMode) { setStatus("done"); return; }
    const token = params.get("t") || "";
    if (!confirm && !token) { setStatus("request"); return; }
    if (!/^[a-f0-9]{64}$/.test(token)) { setStatus("error"); return; }
    // Mail security scanners open every link in a letter, so opening the page must never unsubscribe anyone.
    if (!confirm) { setStatus("ask"); return; }
    supabase.functions.invoke("newsletter-confirm", { body: { token } })
      .then(({ error }) => setStatus(error ? "error" : "done"));
  }, [mode, params, testMode]);
  async function unsubscribe() {
    setStatus("loading");
    const { error } = await supabase.functions.invoke("newsletter-unsubscribe", { body: { token: params.get("t") || "" } });
    setStatus(error ? "error" : "done");
  }
  return (
    <div className="min-h-screen bg-background">
      <SEOHead title={confirm ? "Bekräfta nyhetsbrev" : "Avregistrera nyhetsbrev"} description="Hantera din prenumeration på d365.se." canonicalPath={confirm ? "/nyhetsbrev/bekrafta" : "/nyhetsbrev/avregistrera"} noIndex />
      <Navbar />
      <main className="pt-28 pb-16"><div className="container mx-auto max-w-6xl px-4 text-center">
        <h1 className="text-3xl font-bold mb-5">{status === "request" ? "Avregistrera från partnerbrevet" : status === "ask" ? "Vill du avregistrera dig?" : testMode ? "Testlänken fungerar" : status === "loading" ? (confirm ? "Bekräftar prenumerationen på månadsbrevet" : "Sparar din avregistrering") : status === "done" ? (confirm ? "Prenumerationen är bekräftad" : "Du är avregistrerad") : "Länken är ogiltig"}</h1>
        <p className="text-muted-foreground mb-7">{status === "request" ? "Ange din adress så får du en personlig avregistreringslänk. Dina kollegors prenumerationer påverkas inte." : status === "ask" ? "Bekräfta med knappen. Inget ändras förrän du har klickat." : testMode ? "Detta är en länk från ett testmejl. Ingen prenumeration har ändrats." : status === "done" ? (confirm ? "Tack. Du får månadsbrevet från d365.se." : "Du får inga fler utskick av det här brevet.") : status === "error" ? "Kontrollera att du använder hela länken från mejlet." : "Vänta medan ditt val sparas."}</p>
        {status === "ask" && <div className="mb-8"><Button type="button" onClick={unsubscribe}>Ja, avregistrera mig</Button></div>}
        {status === "request" && <form onSubmit={requestLink} className="mx-auto mb-8 max-w-md text-left space-y-4">
          {requestState === "sent" ? <p role="status">Om adressen får partnerbrevet skickar vi en personlig avregistreringslänk till din inkorg.</p> : <>
            <div><Label htmlFor="unsubscribe-email">Din e-postadress</Label><Input id="unsubscribe-email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" /></div>
            <Button type="submit" disabled={requestState === "sending"}>Skicka avregistreringslänk</Button>
            {requestState === "error" && <p role="alert" className="text-destructive">Länken kunde inte skickas. Försök igen.</p>}
          </>}
        </form>}
        {!confirm && !testMode && status === "done" && (
          <div className="mx-auto mb-8 max-w-md rounded-md border border-border bg-card p-5 text-left">
            {saved === "saved" ? <p className="font-medium">Sparat. Vi kontaktar dig inte.</p> : (
              <>
                <label className="flex items-start gap-3 text-sm">
                  <input type="checkbox" className="mt-1" checked={optout} onChange={(e) => setOptout(e.target.checked)} />
                  <span>Kontakta mig inte heller på annat sätt, till exempel med mejl eller meddelanden från d365.se.</span>
                </label>
                <Button type="button" disabled={!optout || saved === "saving"} onClick={saveOptout} className="mt-4">Spara</Button>
                {saved === "error" && <p className="mt-2 text-sm text-destructive">Det gick inte att spara. Försök igen.</p>}
              </>
            )}
          </div>
        )}
        <Link to="/kunskapscenter/" className="text-primary hover:underline">Till Kunskapscentret</Link>
      </div></main>
      <Footer />
    </div>
  );
}
