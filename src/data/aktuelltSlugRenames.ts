/**
 * Bytta adresser för publicerade Aktuellt-inlägg (beslut Thomas 2026-12-03).
 * Gamla adresser 301:as till nya, både i klienten (App.tsx) och förgenererat (legacy-redirects).
 */
export const AKTUELLT_SLUG_RENAMES: { from: string; to: string }[] = [
  { from: "thomas-laine-cloudahead-ab-51-likes-13-comments-linkedin", to: "behover-vi-verkligen-kopa-crm-system-i-framtiden" },
  { from: "thomas-laine-cloudahead-ab-5-likes-linkedin", to: "miljoner-pa-power-bi-budgeten-fortfarande-i-excel" },
  { from: "microsoft-519984ebe0ed8f4b", to: "business-applications-i-work-iq-allmant-tillgangligt" },
  { from: "microsoft-9b3eae4c8da0ee22", to: "microsoft-ignite-2026-dynamics-365-in-copilot" },
  { from: "microsoft-231b9228e8165dd1", to: "microsoft-contact-center-intelligence-allmant-tillgangligt" },
];

export const aktuelltSlugTarget = (r: { to: string }) => `/aktuellt/${r.to}/`;
