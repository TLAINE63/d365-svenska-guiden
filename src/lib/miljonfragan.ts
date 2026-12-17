// Miljonfrågan: publika typer och hjälpfunktioner. Regler och kategorier delas med serverfunktionerna.
export * from "../../supabase/functions/_shared/miljonfragan";
import { MF_CHOICES, type MfChoice } from "../../supabase/functions/_shared/miljonfragan";

export const MF_PUBLIC_SELECT =
  "id,number,slug,question,answer_a,answer_b,answer_c,answer_d,category,published_at,voting_open,comment,related_links,seo_title,seo_description,updated_at,image_url,image_focus_x,image_focus_y,advice,next_step,og_image_url";

export interface MfRelatedLink { label: string; path: string; kind?: string | null; text?: string | null }
/** Rådgivningsbudskapet för en fråga: rubrik, text och en länk till en sida på d365.se. */
export interface MfNextStep { title: string; text?: string | null; label: string; path: string }

/** Det som behövs för att rita en fråga, både publikt och i Redaktionens förhandsvisning. */
export interface MfStageQuestion {
  id?: string;
  number: number | null;
  question: string;
  answer_a: string;
  answer_b: string;
  answer_c: string;
  answer_d: string;
  category: string;
  published_at: string | null;
  voting_open: boolean;
  image_url: string | null;
  image_focus_x: number | null;
  image_focus_y: number | null;
}

export interface PublicMiljonfraga extends MfStageQuestion {
  id: string;
  number: number;
  slug: string;
  comment: string | null;
  related_links: MfRelatedLink[] | null;
  advice: string | null;
  next_step: MfNextStep | null;
  seo_title: string | null;
  seo_description: string | null;
  updated_at: string;
  /** Länkbild 1200 × 627 för delning; saknas tills den har skapats i Redaktionen. */
  og_image_url?: string | null;
}

export interface MfVoteState { voted: boolean; choice: MfChoice | null; open: boolean; counts?: Record<MfChoice, number> }

export function mfAnswers(q: Pick<MfStageQuestion, "answer_a" | "answer_b" | "answer_c" | "answer_d">): { choice: MfChoice; text: string }[] {
  const texts = [q.answer_a, q.answer_b, q.answer_c, q.answer_d];
  return MF_CHOICES.map((choice, i) => ({ choice, text: texts[i] }));
}

export const mfPath = (slug: string) => `/miljonfragan/${slug}/`;

/** Datum som ÅÅÅÅ-MM-DD i svensk tid. */
export function mfDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm", year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

const VOTER_KEY = "d365_miljonfragan_rostnyckel";

/** Slumpad nyckel som bara används för att en webbläsare ska rösta en gång per fråga. */
export function mfVoterToken(): string | null {
  try {
    let token = localStorage.getItem(VOTER_KEY);
    if (!token || !/^[A-Za-z0-9-]{16,64}$/.test(token)) {
      token = crypto.randomUUID();
      localStorage.setItem(VOTER_KEY, token);
    }
    return token;
  } catch {
    return null;
  }
}
