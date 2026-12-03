// Valfri fråga i webinaranmälan: "Var befinner ni er?". Delas av formulär, redaktion, köparkontakter och CRM-export.
export const WEBINAR_BUYING_STAGES = [
  { value: "funderar", label: "Funderar" },
  { value: "utvarderar", label: "Utvärderar" },
  { value: "har_valt", label: "Har valt system" },
  { value: "i_drift", label: "I drift" },
] as const;

export type WebinarBuyingStage = (typeof WEBINAR_BUYING_STAGES)[number]["value"];

/** Okända eller tomma svar sparas som inget svar, aldrig som en gissad köpfas. */
export function cleanBuyingStage(value: unknown): WebinarBuyingStage | null {
  return WEBINAR_BUYING_STAGES.find((stage) => stage.value === value)?.value ?? null;
}

export function buyingStageLabel(value: unknown): string {
  return WEBINAR_BUYING_STAGES.find((stage) => stage.value === value)?.label ?? "";
}
