import { describe, expect, it } from "vitest";
import { VAAM_CSV_COLUMNS, vaamCsvRow, vaamRow, vaamSign, vaamSignatureOk } from "../../supabase/functions/_shared/vaam";
import { toCsv } from "../../supabase/functions/_shared/demandExport";

const SECRET = "whsec_test_only";
const BODY = '{"id":"curltest-1","event":"linkedin.connection.accepted","version":1,"occurredAt":"2026-11-30T09:00:00.000Z","prospect":{"id":"p-test","firstname":"Test","lastname":"Person","email":"t@exempel.se","company":"Test AB"},"enrollment":{"id":"enr-test","sequenceId":"seq-test","sequenceName":"Test"},"data":{}}';
const NOW = 1_800_000_000;

describe("Vaam-signatur", () => {
  it("godkänner en giltig signatur på råtexten", async () => {
    const sig = await vaamSign(SECRET, String(NOW), BODY);
    expect(await vaamSignatureOk(BODY, `t=${NOW},v1=${sig}`, SECRET, NOW)).toBe(true);
  });
  it("nekar saknad eller felaktig signatur", async () => {
    expect(await vaamSignatureOk(BODY, null, SECRET, NOW)).toBe(false);
    expect(await vaamSignatureOk(BODY, `t=${NOW},v1=0000`, SECRET, NOW)).toBe(false);
    expect(await vaamSignatureOk(BODY, `t=${NOW},v1=${"0".repeat(64)}`, SECRET, NOW)).toBe(false);
    const sig = await vaamSign(SECRET, String(NOW), BODY);
    expect(await vaamSignatureOk(BODY, `t=${NOW},v1=${sig}`, "", NOW)).toBe(false);
  });
  it("nekar ändrad kropp med gammal signatur", async () => {
    const sig = await vaamSign(SECRET, String(NOW), BODY);
    expect(await vaamSignatureOk(BODY.replace("Test AB", "Annat AB"), `t=${NOW},v1=${sig}`, SECRET, NOW)).toBe(false);
  });
  it("nekar tid mer än 5 minuter bakåt eller framåt, godkänner inom 5 minuter", async () => {
    for (const [offset, ok] of [[-900, false], [900, false], [-301, false], [301, false], [-299, true], [299, true]] as const) {
      const t = NOW + offset;
      const sig = await vaamSign(SECRET, String(t), BODY);
      expect(await vaamSignatureOk(BODY, `t=${t},v1=${sig}`, SECRET, NOW)).toBe(ok);
    }
  });
});

describe("Vaam-fältmappning", () => {
  it("mappar kroppen till tabellens fält", () => {
    const row = vaamRow({ ...JSON.parse(BODY), prospect: { ...JSON.parse(BODY).prospect, linkedinProfileUrl: "https://linkedin.com/in/x", jobtitle: "CFO" }, data: { threadLink: "https://t", linkUrl: "https://l", reason: "r" } })!;
    expect(row).toMatchObject({ id: "curltest-1", event: "linkedin.connection.accepted", version: 1, occurred_at: "2026-11-30T09:00:00.000Z", prospect_id: "p-test", prospect_email: "t@exempel.se", prospect_linkedin: "https://linkedin.com/in/x", prospect_firstname: "Test", prospect_lastname: "Person", prospect_company: "Test AB", prospect_jobtitle: "CFO", enrollment_id: "enr-test", sequence_id: "seq-test", sequence_name: "Test", detail: null, thread_link: "https://t", link_url: "https://l", reason: "r" });
  });
  it("fyller detail efter händelsetyp", () => {
    const d = (event: string, data: Record<string, unknown>) => vaamRow({ id: "x", event, occurredAt: "2026-11-30T09:00:00Z", data })!.detail;
    expect(d("linkedin.message.received", { messageText: "Hej" })).toBe("Hej");
    expect(d("linkedin.message.received", {})).toBeNull();
    expect(d("video.watched75", { completionPercentage: 80 })).toBe("80 %");
    expect(d("video.conversion", { conversionType: "cta" })).toBe("cta");
    expect(d("form.submitted", { formTitle: "Kontakt" })).toBe("Kontakt");
    expect(d("webhook.step.reached", { title: "Steg 3" })).toBe("Steg 3");
    expect(d("email.sent", { subject: "Ämne" })).toBe("Ämne");
    expect(d("email.sent", {})).toBeNull();
    expect(d("link.clicked", { messageText: "ska inte med" })).toBeNull();
  });
  it("nekar händelser utan id, typ eller giltig tid", () => {
    expect(vaamRow({ event: "a", occurredAt: "2026-11-30T09:00:00Z" })).toBeNull();
    expect(vaamRow({ id: "x", occurredAt: "2026-11-30T09:00:00Z" })).toBeNull();
    expect(vaamRow({ id: "x", event: "a", occurredAt: "igår" })).toBeNull();
  });
});

describe("vaam-handelser.csv", () => {
  it("har exakt kolumnraden, ISO-datum utan millisekunder och citerar fält med komma, citattecken och radbrytning", () => {
    const row = vaamRow({ ...JSON.parse(BODY), event: "linkedin.message.received", data: { messageText: 'Hej, "du"\nrad två' } })!;
    const csv = toCsv(VAAM_CSV_COLUMNS, [vaamCsvRow(row as unknown as Record<string, unknown>)]);
    const [head] = csv.split("\r\n");
    expect(head).toBe("event_id,event,occurred_at,prospect_id,prospect_email,prospect_linkedin,prospect_firstname,prospect_lastname,prospect_company,prospect_jobtitle,enrollment_id,sequence_id,sequence_name,detail,link_url,thread_link,reason");
    expect(csv).toContain("curltest-1,linkedin.message.received,2026-11-30T09:00:00Z,p-test,t@exempel.se,,Test,Person,Test AB,,enr-test,seq-test,Test,\"Hej, \"\"du\"\"\nrad två\",,,");
    expect(csv).not.toContain("raw");
  });
});
