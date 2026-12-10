import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { ORGANIZATION } from "@/data/organization";

interface Invitation { solution_id: string; email: string; status: string; expires_at: string; token: string }

/**
 * Redaktionens genväg till ISV-profileringen: öppnar samma formulär som leverantören själv får via sin
 * profileringslänk. Återanvänder en giltig redaktionell länk när den finns, skickar aldrig mejl, och det
 * som skickas in granskas i kön precis som leverantörens eget.
 */
export function useIsvProfileLaunch(token: string | null, onSessionExpired: () => void) {
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const baseUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-isv-invitations`;
  const headers = () => ({ Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" });

  const launch = async (id: string, body: Record<string, unknown>) => {
    if (!token) return;
    // Fönstret öppnas direkt vid klicket, annars stoppas det av webbläsarens popup-skydd.
    const tab = window.open("", "_blank");
    setBusy(id);
    try {
      const email = ORGANIZATION.email;
      const list = await fetch(`${baseUrl}?action=list`, { headers: headers() });
      if (list.status === 401) { tab?.close(); return onSessionExpired(); }
      const data = await list.json();
      const existing = ((data.invitations || []) as Invitation[]).find(
        (i) => i.solution_id === id && i.email === email && i.status !== "submitted" && new Date(i.expires_at).getTime() > Date.now(),
      );
      let linkToken = existing?.token;
      if (!linkToken) {
        const res = await fetch(`${baseUrl}?action=create`, { method: "POST", headers: headers(), body: JSON.stringify({ ...body, email, send_email: false }) });
        if (res.status === 401) { tab?.close(); return onSessionExpired(); }
        const created = await res.json();
        if (!res.ok) throw new Error(created?.error || "Kunde inte öppna profileringen");
        linkToken = created.invitation?.token;
      }
      if (!linkToken) throw new Error("Kunde inte öppna profileringen");
      const url = `${window.location.origin}/isv-profil/${linkToken}`;
      if (tab) tab.location.href = url; else window.location.href = url;
    } catch (e) {
      tab?.close();
      toast({ title: "Fel", description: (e as Error).message, variant: "destructive" });
    } finally {
      setBusy(null);
    }
  };

  return { launch, busy };
}
