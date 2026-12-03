// Innehållstyp för Partnernytt (instruktion 1.3, B.0 och C.3). Härleds från den befintliga
// typen news_type, så att det inte finns två parallella kategorisystem. Inläggets id är dess
// stabila content_id (adressen är /partnernytt/artikel/<id>) och partner_id är kopplingen till partnern.
export type PartnerNewsContentType = "kundcase" | "nyhet" | "event" | "erbjudande" | "okand";

const MAP: Record<string, PartnerNewsContentType> = {
  kundcase: "kundcase",
  event: "event",
  webinar: "event",
  erbjudande: "erbjudande",
  artikel: "nyhet",
  produktnyhet: "nyhet",
  rapport: "nyhet",
  analys: "nyhet",
  partnernyhet: "nyhet",
  branschlosning: "nyhet",
};

export function partnerNewsContentType(newsType: string | null | undefined): PartnerNewsContentType {
  return (newsType && MAP[newsType]) || "okand";
}

/** Fullständig metadata krävs för mer än grundpoäng: känd typ och koppling till en partner. */
export function hasCompleteNewsMetadata(row: { news_type?: string | null; partner_id?: string | null }): boolean {
  return partnerNewsContentType(row.news_type) !== "okand" && Boolean(row.partner_id);
}
