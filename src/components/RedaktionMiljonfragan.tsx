import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Copy, CopyPlus, ExternalLink, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import MiljonfragaStage from "@/components/miljonfragan/MiljonfragaStage";
import MiljonfragaLinkedIn from "@/components/miljonfragan/MiljonfragaLinkedIn";
import MiljonfragaStats, { type MfAdminStats } from "@/components/miljonfragan/MiljonfragaStats";
import MiljonfragaLinkPreview from "@/components/miljonfragan/MiljonfragaLinkPreview";
import { miljonfragaLinkedInText, renderMiljonfragaOgImage } from "@/lib/miljonfragaLinkedIn";
import {
  MF_CATEGORIES, MF_CHOICES, MF_LIMITS, MF_LINK_KINDS, MF_MAX_LINKS, mfCategoryLabel, mfDate, mfInternalPath, mfMoveQuestion, mfPath, mfSlugify,
  type MfChoice, type MfNextStep, type MfRelatedLink, type MfStatus,
} from "@/lib/miljonfragan";

interface AdminImage { id: string; name: string; url: string; focus_x: number; focus_y: number }
interface AdminQuestion {
  id: string; number: number; slug: string; internal_title: string; question: string;
  answer_a: string; answer_b: string; answer_c: string; answer_d: string; category: string;
  image_id: string | null; status: MfStatus; published_at: string | null; voting_open: boolean;
  comment: string | null; comment_published: boolean; advice: string | null; next_step: MfNextStep | null; linkedin_text: string | null; og_image_url: string | null;
  related_links: MfRelatedLink[] | null; seo_title: string | null; seo_description: string | null;
  counts: Record<MfChoice, number>;
}
interface FormState {
  id?: string; number: number | null; votes: number; original_date: string; slug_locked: boolean; status: MfStatus; slug: string; internal_title: string; question: string;
  answer_a: string; answer_b: string; answer_c: string; answer_d: string; category: string; image_id: string;
  published_date: string; comment: string; comment_published: boolean; advice: string; next_step: { title: string; text: string; label: string; path: string }; linkedin_text: string;
  related_links: MfRelatedLink[]; seo_title: string; seo_description: string;
}

const ANSWER_KEYS = ["answer_a", "answer_b", "answer_c", "answer_d"] as const;
const STATUS_LABEL: Record<MfStatus, string> = { utkast: "Utkast", publicerad: "Publicerad", arkiverad: "Arkiverad" };
const votesOf = (q: AdminQuestion) => MF_CHOICES.reduce((sum, c) => sum + (q.counts?.[c] || 0), 0);
const NO_STEP = { title: "", text: "", label: "", path: "" };
/** Vanliga nästa steg; rubrik och text skrivs om för varje fråga. */
const STEP_PRESETS = [
  { name: "Second opinion", title: "Har ni fått offerter som är svåra att jämföra?", text: "Jag hjälper er gärna att förstå skillnaderna i leverans, kostnad och risk innan ni fattar beslut.", label: "Be om en second opinion", path: "/second-opinion/" },
  { name: "Partnerjämförelse", title: "Vill ni jämföra partners sida vid sida?", text: "Jämför kompetens, inriktning och erfarenhet hos de partners ni överväger.", label: "Jämför partners", path: "/jamfor-partners/" },
  { name: "Kostnadskalkyl", title: "Vill ni se vad investeringen kan kosta?", text: "Räkna på licenser, införande och löpande kostnader över tid.", label: "Beräkna kostnaden", path: "/kostnad/" },
  { name: "Behovsguiden", title: "Osäkra på var ni ska börja?", text: "Behovsguiden hjälper er att beskriva behovet innan ni pratar med leverantörer.", label: "Starta Behovsguiden", path: "/kom-igang/" },
];
const blank = (imageId = ""): FormState => ({
  number: null, votes: 0, original_date: "", slug_locked: false, status: "utkast", slug: "", internal_title: "", question: "", answer_a: "", answer_b: "", answer_c: "", answer_d: "",
  category: "erp", image_id: imageId, published_date: "", comment: "", comment_published: false, advice: "", next_step: NO_STEP, linkedin_text: "",
  related_links: [], seo_title: "", seo_description: "",
});
const toForm = (q: AdminQuestion): FormState => ({
  id: q.id, number: q.number, votes: votesOf(q), original_date: mfDate(q.published_at),
  slug_locked: q.status !== "utkast" || (Boolean(q.published_at) && new Date(q.published_at!).getTime() <= Date.now()),
  status: q.status, slug: q.slug, internal_title: q.internal_title || "", question: q.question,
  answer_a: q.answer_a, answer_b: q.answer_b, answer_c: q.answer_c, answer_d: q.answer_d, category: q.category,
  image_id: q.image_id || "", published_date: mfDate(q.published_at), comment: q.comment || "", comment_published: q.comment_published,
  advice: q.advice || "", next_step: { title: q.next_step?.title || "", text: q.next_step?.text || "", label: q.next_step?.label || "", path: q.next_step?.path || "" },
  linkedin_text: q.linkedin_text || "", related_links: (q.related_links || []).map((link) => ({ kind: link.kind || "", label: link.label || "", text: link.text || "", path: link.path || "" })), seo_title: q.seo_title || "", seo_description: q.seo_description || "",
});
const fileToBase64 = (file: Blob) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(file);
});

export default function RedaktionMiljonfragan({ token, onSessionExpired }: { token: string | null; onSessionExpired: () => void }) {
  const { toast } = useToast();
  const [view, setView] = useState("bibliotek");
  const [questions, setQuestions] = useState<AdminQuestion[]>([]);
  const [images, setImages] = useState<AdminImage[]>([]);
  const [stats, setStats] = useState<MfAdminStats[]>([]);
  const [statsError, setStatsError] = useState(false);
  const [form, setForm] = useState<FormState>(blank());
  const [slugTouched, setSlugTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newImageName, setNewImageName] = useState("");
  const [newImageFile, setNewImageFile] = useState<File | null>(null);
  const base = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/manage-miljonfragan`;

  const call = useCallback(async (action: string, body?: unknown) => {
    const response = await fetch(`${base}?action=${action}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { Authorization: `Bearer ${token}`, apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401) { onSessionExpired(); return null; }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { toast({ title: "Det gick inte", description: data.error || "Försök igen.", variant: "destructive" }); return null; }
    return data;
  }, [base, token, onSessionExpired, toast]);

  const load = useCallback(async () => {
    if (!token) return null;
    const data = await call("list");
    if (data) { setQuestions(data.questions || []); setImages(data.images || []); setStats(data.stats || []); setStatsError(Boolean(data.stats_error)); }
    return data as { questions: AdminQuestion[]; images: AdminImage[]; stats: MfAdminStats[] } | null;
  }, [token, call]);
  useEffect(() => { load(); }, [load]);

  /** Sparar en färdigritad länkbild för frågan. */
  const saveOgBlob = useCallback(async (id: string, blob: Blob) =>
    Boolean(await call("save-og-image", { id, data_base64: await fileToBase64(blob) })), [call]);
  /** Ritar länkbilden av frågans sparade uppgifter och sparar den. Ett fel stoppar aldrig sparandet av frågan. */
  const createOgImage = useCallback(async (q: AdminQuestion, library: AdminImage[]) => {
    if (!q.question.trim()) return false;
    const photo = library.find((item) => item.id === q.image_id) || null;
    try {
      const { blob } = await renderMiljonfragaOgImage({
        number: q.number, slug: q.slug, question: q.question, answer_a: q.answer_a, answer_b: q.answer_b, answer_c: q.answer_c, answer_d: q.answer_d,
        category: q.category, published_at: q.published_at, voting_open: q.voting_open,
        image_url: photo?.url || null, image_focus_x: photo?.focus_x ?? 50, image_focus_y: photo?.focus_y ?? 30,
      });
      return await saveOgBlob(q.id, blob);
    } catch { return false; }
  }, [saveOgBlob]);
  // Publicerade frågor som saknar länkbild får en automatiskt, en gång per fråga och besök i Redaktionen.
  const ogTried = useRef(new Set<string>());
  useEffect(() => {
    const missing = questions.filter((q) => q.status === "publicerad" && !q.og_image_url && q.question.trim() && !ogTried.current.has(q.id));
    if (!missing.length) return;
    missing.forEach((q) => ogTried.current.add(q.id));
    (async () => {
      let created = false;
      for (const q of missing) created = (await createOgImage(q, images)) || created;
      if (created) load();
    })();
  }, [questions, images, createOgImage, load]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const image = images.find((item) => item.id === form.image_id) || null;
  const locked = form.votes > 0;
  const tooLong = form.question.length > MF_LIMITS.question || ANSWER_KEYS.some((key) => form[key].length > MF_LIMITS.answer);
  const slug = form.slug || mfSlugify(form.question);
  const publicUrl = `https://d365.se${mfPath(slug)}`;
  const preview = useMemo(() => ({
    number: form.number, question: form.question, answer_a: form.answer_a, answer_b: form.answer_b, answer_c: form.answer_c, answer_d: form.answer_d,
    category: form.category, published_at: form.published_date ? new Date(`${form.published_date}T00:00:00`).toISOString() : null, voting_open: true,
    image_url: image?.url || null, image_focus_x: image?.focus_x ?? 50, image_focus_y: image?.focus_y ?? 30,
  }), [form, image]);
  const savedQuestion = questions.find((q) => q.id === form.id) || null;
  const linkedInPreview = useMemo(() => ({ ...preview, slug }), [preview, slug]);
  const generatedLinkedInText = miljonfragaLinkedInText(linkedInPreview);
  const linkedinText = form.linkedin_text.trim() ? form.linkedin_text : generatedLinkedInText;

  const edit = (q: AdminQuestion) => { setForm(toForm(q)); setSlugTouched(true); setView("fraga"); };
  const create = () => { setForm(blank(images[0]?.id || "")); setSlugTouched(false); setView("fraga"); };
  const moveQuestion = async (id: string, position: number) => {
    if (busy) return;
    setBusy(true);
    try {
      const ordered = mfMoveQuestion(questions, id, position);
      const data = await call("reorder", { ids: ordered.map((q) => q.id) });
      await load();
      if (data) toast({ title: "Planeringsordningen är sparad" });
    } finally { setBusy(false); }
  };
  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); toast({ title: `${label} är kopierad` }); }
    catch { toast({ title: "Kunde inte kopiera", variant: "destructive" }); }
  };

  const save = async (): Promise<AdminQuestion | null> => {
    if (tooLong) { toast({ title: "Texten är för lång", description: "Korta frågan eller svaren så att de ryms i rutorna.", variant: "destructive" }); return null; }
    setBusy(true);
    const data = await call("save", {
      id: form.id, slug, internal_title: form.internal_title, question: form.question,
      answer_a: form.answer_a, answer_b: form.answer_b, answer_c: form.answer_c, answer_d: form.answer_d,
      category: form.category, image_id: form.image_id || null,
      // Skickas bara när datumet har ändrats, så att den ursprungliga tidpunkten och ordningen behålls.
      ...(form.id && form.published_date === form.original_date ? {} : { published_at: form.published_date ? new Date(`${form.published_date}T00:00:00`).toISOString() : null }),
      comment: form.comment, comment_published: form.comment_published, advice: form.advice, linkedin_text: linkedinText,
      related_links: form.related_links.filter((link) => link.label.trim() || link.path.trim())
        .map((link) => ({ kind: link.kind || null, label: link.label, text: link.text || "", path: link.path })),
      next_step: Object.values(form.next_step).some((value) => value.trim()) ? form.next_step : null,
      seo_title: form.seo_title, seo_description: form.seo_description,
    });
    if (!data) { setBusy(false); return null; }
    // Länkbilden följer alltid den sparade frågan, så att LinkedIn aldrig visar en äldre formulering.
    ogTried.current.add(data.question.id);
    const ogSaved = await createOgImage(data.question as AdminQuestion, images);
    setBusy(false);
    const list = await load();
    const saved = list?.questions.find((q) => q.id === data.question.id) || null;
    if (saved) { setForm(toForm(saved)); setSlugTouched(true); }
    toast(ogSaved || !String(data.question.question || "").trim()
      ? { title: "Frågan är sparad" }
      : { title: "Frågan är sparad", description: "Länkbilden för LinkedIn kunde inte skapas. Prova Spara länkbild under förhandsvisningen." });
    return saved;
  };

  const setStatus = async (id: string, status: MfStatus) => {
    setBusy(true);
    const data = await call("status", { id, status });
    setBusy(false);
    if (!data) return;
    const list = await load();
    const updated = list?.questions.find((q) => q.id === id);
    if (updated && form.id === id) setForm(toForm(updated));
    toast({ title: status === "publicerad" ? "Frågan är publicerad" : status === "arkiverad" ? "Frågan är arkiverad" : "Frågan är avpublicerad" });
  };
  const publishFromForm = async () => { const saved = await save(); if (saved) await setStatus(saved.id, "publicerad"); };
  const setVoting = async (q: AdminQuestion, open: boolean) => { if (await call("voting", { id: q.id, open })) { toast({ title: open ? "Omröstningen är öppen" : "Omröstningen är stängd" }); load(); } };
  const duplicate = async (q: AdminQuestion) => {
    const data = await call("duplicate", { id: q.id });
    if (!data) return;
    const list = await load();
    const copyRow = list?.questions.find((item) => item.id === data.question.id);
    if (copyRow) edit(copyRow);
    toast({ title: "En kopia är skapad som utkast" });
  };
  const resetVotes = async () => {
    if (!form.id || !confirm(`Ta bort alla ${form.votes} röster som finns just nu på Miljonfråga ${form.number}? Det går inte att ångra. Röster som kommer in senare berörs inte.`)) return;
    setBusy(true);
    const data = await call("reset-votes", { id: form.id });
    setBusy(false);
    if (!data) return;
    const list = await load();
    const updated = list?.questions.find((q) => q.id === form.id);
    if (updated) setForm(toForm(updated));
    toast({ title: data.removed === 1 ? "1 röst är borttagen" : `${data.removed} röster är borttagna` });
  };
  const setLink = (i: number, patch: Partial<MfRelatedLink>) => set("related_links", form.related_links.map((item, k) => (k === i ? { ...item, ...patch } : item)));
  const setStep = (patch: Partial<FormState["next_step"]>) => set("next_step", { ...form.next_step, ...patch });
  /** En inklistrad d365.se-adress görs om till sidans sökväg, utan spårningstillägg. */
  const cleanPath = (value: string) => mfInternalPath(value) || value.trim();
  const remove = async (q: AdminQuestion) => {
    if (!confirm(`Ta bort utkastet Miljonfråga ${q.number}?`)) return;
    if (await call("delete", { id: q.id })) { toast({ title: "Utkastet är borttaget" }); load(); }
  };

  const uploadImage = async () => {
    if (!newImageFile || !newImageName.trim()) return;
    setBusy(true);
    const data = await call("upload-image", { name: newImageName.trim(), data_base64: await fileToBase64(newImageFile), content_type: newImageFile.type });
    setBusy(false);
    if (!data) return;
    setNewImageName(""); setNewImageFile(null);
    toast({ title: "Bilden är uppladdad" });
    load();
  };
  const patchImage = (id: string, patch: Partial<AdminImage>) => setImages((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  const saveImage = async (item: AdminImage) => { if (await call("save-image", { id: item.id, name: item.name, focus_x: item.focus_x, focus_y: item.focus_y })) toast({ title: "Bilden är sparad" }); };
  const deleteImage = async (item: AdminImage) => {
    if (!confirm(`Ta bort grundbilden ${item.name}?`)) return;
    if (await call("delete-image", { id: item.id })) { toast({ title: "Bilden är borttagen" }); load(); }
  };

  const counter = (value: string, max: number) => (
    <span className={`text-xs ${value.length > max ? "font-semibold text-destructive" : "text-muted-foreground"}`}>
      {value.length}/{max}{value.length > max ? " – för lång, ryms inte i rutan" : ""}
    </span>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Miljonfrågan</CardTitle>
        <CardDescription>Skapa frågor, publicera dem på d365.se/miljonfragan/, följ rösterna och lägg till din kommentar när frågan varit ute en tid.</CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={view} onValueChange={setView}>
          <TabsList>
            <TabsTrigger value="bibliotek">Frågebibliotek</TabsTrigger>
            <TabsTrigger value="fraga">{form.id ? `Redigera fråga ${form.number}` : "Ny fråga"}</TabsTrigger>
            <TabsTrigger value="statistik">Statistik</TabsTrigger>
            <TabsTrigger value="bilder">Grundbilder</TabsTrigger>
          </TabsList>

          <TabsContent value="bibliotek" className="space-y-4">
            <Button onClick={create}><Plus className="mr-2 h-4 w-4" />Ny fråga</Button>
            <p className="text-sm text-muted-foreground">Ändra planeringsordningen med pilarna eller välj en plats. Ordningen sparas direkt. Frågenummer, länkar och publiceringsdatum ändras inte. På sajten visas fortfarande den senast publicerade frågan först.</p>
            {questions.length === 0 ? <p className="text-sm text-muted-foreground">Inga frågor ännu.</p> : (
              <Table>
                <TableHeader><TableRow>
                  <TableHead className="px-2">Ordning</TableHead><TableHead className="px-2">Nr</TableHead><TableHead className="px-2">Fråga</TableHead><TableHead className="px-2">Status</TableHead>
                  <TableHead className="px-2">Röster</TableHead><TableHead className="px-2">Bild</TableHead><TableHead className="px-2">Kommentar</TableHead><TableHead className="px-2 text-right">Åtgärder</TableHead>
                </TableRow></TableHeader>
                <TableBody>{questions.map((q, index) => {
                  const img = images.find((item) => item.id === q.image_id);
                  return (
                    <TableRow key={q.id}>
                      <TableCell className="px-2">
                        <div className="flex items-center gap-1">
                          <Button size="icon" variant="outline" className="h-8 w-8 shrink-0" disabled={busy || index === 0} aria-label={`Flytta fråga ${q.number} upp`} onClick={() => moveQuestion(q.id, index - 1)}><ArrowUp className="h-4 w-4" /></Button>
                          <Button size="icon" variant="outline" className="h-8 w-8 shrink-0" disabled={busy || index === questions.length - 1} aria-label={`Flytta fråga ${q.number} ned`} onClick={() => moveQuestion(q.id, index + 1)}><ArrowDown className="h-4 w-4" /></Button>
                          <select aria-label={`Plats för fråga ${q.number}`} disabled={busy} value={index} onChange={(e) => moveQuestion(q.id, Number(e.target.value))} className="h-8 rounded-md border border-input bg-background px-1 text-sm text-foreground">
                            {questions.map((item, place) => <option key={item.id} value={place}>{place + 1}</option>)}
                          </select>
                        </div>
                      </TableCell>
                      <TableCell className="px-2 font-semibold">{q.number}</TableCell>
                      <TableCell className="px-2">
                        <div className="font-medium">{q.question || "Ingen frågeställning ännu"}</div>
                        <div className="mt-1 text-xs text-muted-foreground">{mfCategoryLabel(q.category)}{q.internal_title ? ` · ${q.internal_title}` : ""}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap px-2">
                        <Badge variant={q.status === "publicerad" ? "default" : "secondary"}>{STATUS_LABEL[q.status]}</Badge>
                        <div className="mt-1 text-xs text-muted-foreground">{q.voting_open ? "Omröstning öppen" : "Omröstning stängd"}</div>
                        {q.published_at && <div className="text-xs text-muted-foreground">Publicerad {mfDate(q.published_at)}</div>}
                      </TableCell>
                      <TableCell className="px-2">{votesOf(q)}</TableCell>
                      <TableCell className="px-2">{img ? <img src={img.url} alt={img.name} title={img.name} className="h-10 w-10 rounded object-cover" style={{ objectPosition: `${img.focus_x}% ${img.focus_y}%` }} /> : "–"}</TableCell>
                      <TableCell className="px-2 text-sm">{!q.comment ? "Saknas" : q.comment_published ? "Publicerad" : "Utkast"}</TableCell>
                      <TableCell className="w-[17rem] px-2">
                        <div className="flex flex-wrap justify-end gap-1">
                          <Button size="sm" variant="outline" onClick={() => edit(q)} title="Redigera"><Pencil className="h-4 w-4" /></Button>
                          <Button size="sm" variant="outline" onClick={() => duplicate(q)} title="Duplicera"><CopyPlus className="h-4 w-4" /></Button>
                          {q.status === "publicerad" && <Button size="sm" variant="outline" asChild title="Visa på sajten"><a href={mfPath(q.slug)} target="_blank" rel="noreferrer"><ExternalLink className="h-4 w-4" /></a></Button>}
                          {q.status === "publicerad"
                            ? <Button size="sm" variant="outline" onClick={() => setStatus(q.id, "utkast")}>Avpublicera</Button>
                            : <Button size="sm" onClick={() => setStatus(q.id, "publicerad")}>Publicera</Button>}
                          <Button size="sm" variant="outline" onClick={() => setVoting(q, !q.voting_open)}>{q.voting_open ? "Stäng omröstning" : "Öppna omröstning"}</Button>
                          {q.status !== "arkiverad" && <Button size="sm" variant="outline" onClick={() => setStatus(q.id, "arkiverad")}>Arkivera</Button>}
                          {q.status === "utkast" && votesOf(q) === 0 && <Button size="sm" variant="outline" onClick={() => remove(q)} title="Ta bort utkast"><Trash2 className="h-4 w-4" /></Button>}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}</TableBody>
              </Table>
            )}
            <p className="text-xs text-muted-foreground">Publicerade frågor syns på sajten. En stängd omröstning visar resultatet men tar inte emot fler röster. Arkiverade frågor och utkast syns inte för besökare.</p>
          </TabsContent>

          <TabsContent value="statistik">
            <MiljonfragaStats questions={questions} stats={stats} statsError={statsError} />
          </TabsContent>

          <TabsContent value="fraga">
            <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,28rem)]">
              <div className="space-y-4">
                {locked && <p className="rounded-md border border-border bg-muted p-3 text-sm">Frågan har {form.votes} {form.votes === 1 ? "röst" : "röster"}. Frågeställning och svarsalternativ är därför låsta. Duplicera frågan om innehållet behöver ändras. <button type="button" className="font-semibold text-primary underline" disabled={busy} onClick={resetVotes}>Nollställ rösterna</button> om det bara är teströster före lansering.</p>}
                <div><Label htmlFor="mf-intern">Intern titel</Label><Input id="mf-intern" value={form.internal_title} onChange={(e) => set("internal_title", e.target.value)} placeholder="Syns bara i Redaktionen" /></div>
                <div>
                  <div className="flex items-baseline justify-between"><Label htmlFor="mf-fraga">Frågeställning</Label>{counter(form.question, MF_LIMITS.question)}</div>
                  <Textarea id="mf-fraga" rows={3} disabled={locked} value={form.question}
                    onChange={(e) => setForm((prev) => ({ ...prev, question: e.target.value, slug: slugTouched ? prev.slug : mfSlugify(e.target.value) }))} />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {ANSWER_KEYS.map((key, i) => (
                    <div key={key}>
                      <div className="flex items-baseline justify-between"><Label htmlFor={`mf-${key}`}>Svar {MF_CHOICES[i]}</Label>{counter(form[key], MF_LIMITS.answer)}</div>
                      <Input id={`mf-${key}`} disabled={locked} value={form[key]} onChange={(e) => set(key, e.target.value)} />
                    </div>
                  ))}
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label>Kategori</Label>
                    <Select value={form.category} onValueChange={(value) => set("category", value)}>
                      <SelectTrigger aria-label="Kategori"><SelectValue /></SelectTrigger>
                      <SelectContent>{MF_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label>Grundbild</Label>
                    <Select value={form.image_id || "ingen"} onValueChange={(value) => set("image_id", value === "ingen" ? "" : value)}>
                      <SelectTrigger aria-label="Grundbild"><SelectValue /></SelectTrigger>
                      <SelectContent><SelectItem value="ingen">Ingen bild</SelectItem>{images.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div><Label htmlFor="mf-datum">Publiceringsdatum</Label><Input id="mf-datum" type="date" value={form.published_date} onChange={(e) => set("published_date", e.target.value)} /><p className="mt-1 text-xs text-muted-foreground">Tomt datum betyder att frågan visas direkt när du publicerar. Ett framtida datum visar den först den dagen.</p></div>
                  <div><Label htmlFor="mf-slug">Adress</Label><Input id="mf-slug" disabled={form.slug_locked} title={form.slug_locked ? "Adressen är låst eftersom frågan har varit publicerad" : undefined} value={form.slug} placeholder={mfSlugify(form.question)} onChange={(e) => { setSlugTouched(true); set("slug", mfSlugify(e.target.value)); }} /><p className="mt-1 break-all text-xs text-muted-foreground">{publicUrl}</p></div>
                </div>

                <div>
                  <Label htmlFor="mf-kommentar">Thomas reflekterar</Label>
                  <Textarea id="mf-kommentar" rows={7} value={form.comment} onChange={(e) => set("comment", e.target.value)} placeholder="Varför frågan är relevant, vilka avvägningar som finns och när olika alternativ kan vara motiverade." />
                  <p className="mt-1 text-xs text-muted-foreground">Tom rad ger nytt stycke. Skriv **så här** för fetstil.</p>
                  <label className="mt-2 flex items-center gap-3 text-sm"><Switch checked={form.comment_published} onCheckedChange={(checked) => set("comment_published", checked)} disabled={!form.comment.trim()} />Visa kommentaren på sajten</label>
                </div>
                <div>
                  <div className="flex items-baseline justify-between"><Label htmlFor="mf-rad">Mitt råd</Label>{counter(form.advice, 300)}</div>
                  <Textarea id="mf-rad" rows={2} value={form.advice} onChange={(e) => set("advice", e.target.value)} placeholder="En eller två meningar som lyfts fram under reflektionen." />
                  <p className="mt-1 text-xs text-muted-foreground">Visas i en egen ruta under reflektionen, bara när kommentaren visas på sajten.</p>
                </div>

                <div>
                  <Label>Fördjupningslänkar på d365.se (högst {MF_MAX_LINKS})</Label>
                  <div className="space-y-3">
                    {form.related_links.map((link, i) => (
                      <div key={i} className="space-y-2 rounded-md border border-border p-3">
                        <div className="grid gap-2 sm:grid-cols-[11rem_minmax(0,1fr)_auto]">
                          <Select value={link.kind || "ingen"} onValueChange={(value) => setLink(i, { kind: value === "ingen" ? "" : value })}>
                            <SelectTrigger aria-label={`Typ ${i + 1}`}><SelectValue /></SelectTrigger>
                            <SelectContent><SelectItem value="ingen">Ingen etikett</SelectItem>{MF_LINK_KINDS.map((kind) => <SelectItem key={kind} value={kind}>{kind}</SelectItem>)}</SelectContent>
                          </Select>
                          <Input aria-label={`Rubrik ${i + 1}`} maxLength={80} placeholder="Rubrik, till exempel Vad kostar Dynamics 365?" value={link.label} onChange={(e) => setLink(i, { label: e.target.value })} />
                          <Button type="button" variant="outline" size="icon" title="Ta bort länk" onClick={() => set("related_links", form.related_links.filter((_, k) => k !== i))}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                        <Input aria-label={`Beskrivning ${i + 1}`} maxLength={160} placeholder="Vad besökaren får ut av sidan" value={link.text || ""} onChange={(e) => setLink(i, { text: e.target.value })} />
                        <Input aria-label={`Sida ${i + 1}`} placeholder="/kostnad/ eller hela adressen från d365.se" value={link.path} onChange={(e) => setLink(i, { path: e.target.value })} onBlur={(e) => setLink(i, { path: cleanPath(e.target.value) })} />
                      </div>
                    ))}
                  </div>
                  {form.related_links.length < MF_MAX_LINKS && <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => set("related_links", [...form.related_links, { kind: "", label: "", text: "", path: "" }])}><Plus className="mr-1 h-4 w-4" />Lägg till länk</Button>}
                  <p className="mt-1 text-xs text-muted-foreground">Klistra in adressen från d365.se. Den görs om till sidans sökväg och spårningstillägg tas bort.</p>
                </div>

                <div className="space-y-2">
                  <Label>Rekommenderat nästa steg</Label>
                  <div className="flex flex-wrap gap-2">
                    {STEP_PRESETS.map((preset) => (
                      <Button key={preset.name} type="button" variant="outline" size="sm" onClick={() => set("next_step", { title: preset.title, text: preset.text, label: preset.label, path: preset.path })}>{preset.name}</Button>
                    ))}
                    <Button type="button" variant="ghost" size="sm" onClick={() => set("next_step", NO_STEP)}>Inget</Button>
                  </div>
                  <Input aria-label="Nästa steg, rubrik" maxLength={120} placeholder="Rubrik, till exempel Har ni fått offerter som är svåra att jämföra?" value={form.next_step.title} onChange={(e) => setStep({ title: e.target.value })} />
                  <Textarea aria-label="Nästa steg, text" rows={2} maxLength={300} placeholder="Ditt budskap till den som just har svarat på frågan" value={form.next_step.text} onChange={(e) => setStep({ text: e.target.value })} />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input aria-label="Nästa steg, knapptext" maxLength={60} placeholder="Knapptext" value={form.next_step.label} onChange={(e) => setStep({ label: e.target.value })} />
                    <Input aria-label="Nästa steg, sida" placeholder="/second-opinion/" value={form.next_step.path} onChange={(e) => setStep({ path: e.target.value })} onBlur={(e) => setStep({ path: cleanPath(e.target.value) })} />
                  </div>
                  <p className="text-xs text-muted-foreground">Visas under fördjupningslänkarna och ersätter den allmänna raden "Osäker på vad som är rätt nästa steg?" på frågans sida.</p>
                </div>

                <div>
                  <Label htmlFor="mf-linkedin">LinkedIn-text</Label>
                  <Textarea id="mf-linkedin" rows={10} value={linkedinText} onChange={(e) => set("linkedin_text", e.target.value)} placeholder="Frågan, en diskussionsstartare och länken till frågan." />
                  <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">Textförslaget bygger på frågan, svaren och länken. Redigera det gärna innan du publicerar på LinkedIn.</p>
                    {form.linkedin_text.trim() && form.linkedin_text !== generatedLinkedInText && <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => set("linkedin_text", "")}>Återställ textförslag</Button>}
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><Label htmlFor="mf-seo-titel">SEO-titel</Label><Input id="mf-seo-titel" maxLength={70} value={form.seo_title} onChange={(e) => set("seo_title", e.target.value)} placeholder="Lämna tomt för frågan som titel" /></div>
                  <div><Label htmlFor="mf-seo-text">SEO-beskrivning</Label><Input id="mf-seo-text" maxLength={160} value={form.seo_description} onChange={(e) => set("seo_description", e.target.value)} placeholder="Lämna tomt för automatisk text" /></div>
                </div>

                <div className="flex flex-wrap gap-2 border-t border-border pt-4">
                  <Button onClick={() => save()} disabled={busy}>Spara</Button>
                  {form.status === "publicerad"
                    ? <Button variant="outline" disabled={busy || !form.id} onClick={() => form.id && setStatus(form.id, "utkast")}>Avpublicera</Button>
                    : <Button variant="outline" disabled={busy} onClick={publishFromForm}>Spara och publicera</Button>}
                  <Button variant="outline" onClick={() => copy(publicUrl, "Adressen")}><Copy className="mr-2 h-4 w-4" />Kopiera adress</Button>
                  <Button variant="outline" disabled={!linkedinText.trim()} onClick={() => copy(linkedinText, "LinkedIn-texten")}><Copy className="mr-2 h-4 w-4" />Kopiera LinkedIn-text</Button>
                </div>
                <p className="text-sm text-muted-foreground">Status: {STATUS_LABEL[form.status]}{form.id ? "" : " (inte sparad ännu)"}</p>
              </div>

              <div>
                <p className="mb-2 text-sm font-semibold">Förhandsvisning</p>
                <div className="miljonfragan"><MiljonfragaStage question={preview} preview /></div>
                <p className="mt-2 text-xs text-muted-foreground">Så visas frågan på sajten. Röstningen är avstängd i förhandsvisningen.</p>
                <MiljonfragaLinkedIn question={linkedInPreview} text={linkedinText} />
                <MiljonfragaLinkPreview
                  question={linkedInPreview}
                  text={linkedinText}
                  savedUrl={savedQuestion?.og_image_url || null}
                  published={savedQuestion?.status === "publicerad"}
                  onCopy={copy}
                  onSave={savedQuestion ? async () => {
                    // Alltid av den sparade frågan, aldrig av osparade ändringar i formuläret.
                    const ok = await createOgImage(savedQuestion, images);
                    if (ok) { await load(); toast({ title: "Länkbilden är sparad" }); }
                    return ok;
                  } : undefined}
                />
              </div>
            </div>
          </TabsContent>

          <TabsContent value="bilder" className="space-y-6">
            <div className="rounded-md border border-border p-4">
              <p className="font-semibold">Ladda upp en grundbild</p>
              <p className="text-sm text-muted-foreground">Bilder på Thomas i studion, utan text, frågor eller svarsrutor. PNG, JPG eller WebP, högst 8 MB.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div><Label htmlFor="mf-bildnamn">Namn</Label><Input id="mf-bildnamn" value={newImageName} onChange={(e) => setNewImageName(e.target.value)} placeholder="Till exempel Skeptisk" /></div>
                <div><Label htmlFor="mf-bildfil">Bildfil</Label><Input id="mf-bildfil" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setNewImageFile(e.target.files?.[0] || null)} /></div>
                <Button onClick={uploadImage} disabled={busy || !newImageFile || !newImageName.trim()}><Upload className="mr-2 h-4 w-4" />Ladda upp</Button>
              </div>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {images.map((item) => {
                const used = questions.filter((q) => q.image_id === item.id).length;
                return (
                  <div key={item.id} className="space-y-3 rounded-md border border-border p-4">
                    <div className="aspect-[4/3] overflow-hidden rounded bg-muted"><img src={item.url} alt={item.name} className="h-full w-full object-cover" style={{ objectPosition: `${item.focus_x}% ${item.focus_y}%` }} /></div>
                    <div><Label htmlFor={`mf-namn-${item.id}`}>Namn</Label><Input id={`mf-namn-${item.id}`} value={item.name} onChange={(e) => patchImage(item.id, { name: e.target.value })} /></div>
                    <div><Label htmlFor={`mf-x-${item.id}`}>Beskärning i sidled ({item.focus_x} %)</Label><input id={`mf-x-${item.id}`} type="range" min={0} max={100} value={item.focus_x} onChange={(e) => patchImage(item.id, { focus_x: Number(e.target.value) })} className="w-full" /></div>
                    <div><Label htmlFor={`mf-y-${item.id}`}>Beskärning i höjdled ({item.focus_y} %)</Label><input id={`mf-y-${item.id}`} type="range" min={0} max={100} value={item.focus_y} onChange={(e) => patchImage(item.id, { focus_y: Number(e.target.value) })} className="w-full" /></div>
                    <p className="text-xs text-muted-foreground">{used ? `Används av ${used} ${used === 1 ? "fråga" : "frågor"}` : "Används inte ännu"}</p>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => saveImage(item)}>Spara</Button>
                      <Button size="sm" variant="outline" disabled={used > 0} title={used ? "Byt bild på frågorna först" : undefined} onClick={() => deleteImage(item)}>Ta bort</Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
