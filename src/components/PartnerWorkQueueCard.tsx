import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { PARTNER_BRAND_THEMES } from "@/data/partnerBrandThemePrototype";
import { buildWorkQueue, QUEUE_KIND_LABELS, type QueueIssueKind } from "@/lib/partnerWorkQueue";

interface Props {
  partners: { id: string; name: string; slug?: string; information_status?: string | null; information_verified_at?: string | null; partner_updated_at?: string | null }[];
}

interface Publication { built: string; partners: Record<string, Record<string, string>> }

const COPY = Object.fromEntries(Object.entries(PARTNER_BRAND_THEMES).map(([slug, theme]) => [slug, theme.compact]));
const stamp = (iso: string) => new Date(iso).toLocaleString("sv-SE", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Redaktion: publicerade partnerprofiler som behöver en åtgärd. Visar bara rader med avvikelse. */
export default function PartnerWorkQueueCard({ partners }: Props) {
  const [kind, setKind] = useState<QueueIssueKind | "alla">("alla");

  const live = useQuery({
    queryKey: ["work-queue-live-partners"],
    queryFn: async () => {
      const { data, error } = await (supabase as any).from("partners_public").select("*").eq("is_featured", true).order("name");
      if (error) throw error;
      return (data || []) as { slug: string; name: string }[];
    },
  });
  const publication = useQuery({
    queryKey: ["work-queue-publication"],
    queryFn: async (): Promise<Publication | null> => {
      try {
        const res = await fetch("/partner-publication.json", { cache: "no-store" });
        const body = res.ok ? await res.json() : null;
        return body?.partners ? body : null;
      } catch { return null; }
    },
  });

  const rows = useMemo(
    () => (live.data ? buildWorkQueue({ live: live.data, admin: partners, published: publication.data?.partners ?? null, copy: COPY }) : []),
    [live.data, partners, publication.data],
  );
  const counts = useMemo(() => {
    const c = {} as Record<QueueIssueKind, number>;
    for (const r of rows) for (const k of new Set(r.issues.map((i) => i.kind))) c[k] = (c[k] || 0) + 1;
    return c;
  }, [rows]);
  const shown = kind === "alla" ? rows : rows.map((r) => ({ ...r, issues: r.issues.filter((i) => i.kind === kind) })).filter((r) => r.issues.length);
  const loading = live.isLoading || publication.isLoading;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Arbetskö för publicerade profiler</CardTitle>
        <CardDescription>
          {loading ? "Hämtar partneruppgifter…" : live.isError ? "Partneruppgifterna gick inte att hämta. Ladda om sidan." : rows.length === 0 ? "Inget att åtgärda just nu." : `${rows.length} av ${live.data?.length ?? 0} publicerade profiler behöver en åtgärd.`}{" "}
          {publication.data
            ? `Sajten publicerades senast ${stamp(publication.data.built)}.`
            : !loading && "Jämförelsen med senaste publicering visas efter nästa publicering."}
        </CardDescription>
      </CardHeader>
      {rows.length > 0 && (
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(["alla", ...(Object.keys(QUEUE_KIND_LABELS) as QueueIssueKind[]).filter((k) => counts[k])] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                aria-pressed={kind === k}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${kind === k ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background text-foreground hover:bg-muted"}`}
              >
                {k === "alla" ? `Alla (${rows.length})` : `${QUEUE_KIND_LABELS[k]} (${counts[k]})`}
              </button>
            ))}
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Partner</TableHead>
                  <TableHead>Avvikelse</TableHead>
                  <TableHead>Vad som avviker</TableHead>
                  <TableHead>Att göra</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.flatMap((r) => r.issues.map((issue, i) => (
                  <TableRow key={`${r.slug}-${issue.kind}-${i}`}>
                    <TableCell className="font-medium align-top">
                      {i === 0 && <a href={`/partner/${r.slug}/`} target="_blank" rel="noreferrer" className="underline underline-offset-2">{r.name}</a>}
                    </TableCell>
                    <TableCell className="align-top"><Badge variant="outline" className="whitespace-nowrap">{issue.label}</Badge></TableCell>
                    <TableCell className="align-top text-sm text-muted-foreground">{issue.detail}</TableCell>
                    <TableCell className="align-top text-sm font-medium">{issue.action}</TableCell>
                  </TableRow>
                )))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      )}
    </Card>
  );
}
