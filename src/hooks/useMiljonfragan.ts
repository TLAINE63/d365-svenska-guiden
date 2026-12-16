import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { MF_PUBLIC_SELECT, mfVoterToken, type MfChoice, type MfVoteState, type PublicMiljonfraga } from "@/lib/miljonfragan";

export function useMiljonfragor(initialData: PublicMiljonfraga[] | null = null) {
  return useQuery({
    queryKey: ["miljonfragor"],
    initialData: initialData || undefined,
    staleTime: 60_000,
    queryFn: async (): Promise<PublicMiljonfraga[]> => {
      const { data, error } = await supabase.from("miljonfragor_public").select(MF_PUBLIC_SELECT)
        .order("published_at", { ascending: false }).order("number", { ascending: false });
      if (error) throw error;
      return (data || []) as unknown as PublicMiljonfraga[];
    },
  });
}

export function useMiljonfraga(slug: string | undefined, initialData: PublicMiljonfraga | null = null) {
  return useQuery({
    queryKey: ["miljonfraga", slug],
    initialData: initialData || undefined,
    staleTime: 60_000,
    enabled: Boolean(slug),
    queryFn: async (): Promise<PublicMiljonfraga | null> => {
      const { data, error } = await supabase.from("miljonfragor_public").select(MF_PUBLIC_SELECT).eq("slug", slug!).maybeSingle();
      if (error) throw error;
      return (data as unknown as PublicMiljonfraga | null) ?? null;
    },
  });
}

/** Antal röster per publicerad fråga (bara totalsumma). */
export function useMiljonfragaTotals() {
  return useQuery({
    queryKey: ["miljonfraga-totals"],
    staleTime: 30_000,
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.rpc("public_miljonfraga_totals");
      if (error) throw error;
      return Object.fromEntries((data || []).map((row) => [row.question_id, Number(row.votes) || 0]));
    },
  });
}

async function callVote(body: Record<string, unknown>): Promise<MfVoteState> {
  const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/miljonfragan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.error || "Rösten kunde inte sparas. Försök igen.");
  return data as MfVoteState;
}

/** Besökarens röst och, efter röstning eller avslutad omröstning, fördelningen. */
export function useMiljonfragaVote(questionId: string | undefined) {
  const queryClient = useQueryClient();
  const key = ["miljonfraga-vote", questionId];
  const state = useQuery({
    queryKey: key,
    enabled: Boolean(questionId),
    staleTime: 15_000,
    retry: false,
    queryFn: async (): Promise<MfVoteState> => {
      const voter = mfVoterToken();
      if (!voter) return { voted: false, choice: null, open: true };
      return callVote({ action: "results", question_id: questionId, voter });
    },
  });
  const vote = useMutation({
    mutationFn: async (choice: MfChoice): Promise<MfVoteState> => {
      const voter = mfVoterToken();
      if (!voter) throw new Error("Webbläsaren tillåter inte att rösten sparas. Tillåt lokal lagring och försök igen.");
      return callVote({ action: "vote", question_id: questionId, voter, choice });
    },
    onSuccess: (data) => {
      queryClient.setQueryData(key, data);
      queryClient.invalidateQueries({ queryKey: ["miljonfraga-totals"] });
    },
  });
  return { state, vote };
}
