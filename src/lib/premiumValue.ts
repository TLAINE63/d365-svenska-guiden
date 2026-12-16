import { ORDER_PRICES, FINDERS_FEE_RATE, FINDERS_FEE_RATE_GRUND, FINDERS_FEE_CAP } from "@/lib/partnerOrder";

/** Effektiv månadskostnad vid årsbetalning, avrundad till hela kronor. */
export function effectiveMonthly(areas: 1 | 2 | 3): number {
  return Math.round(ORDER_PRICES.year[areas] / 12);
}

/** Fakturerat konsult- och projektvärde under 12 månader från tecknat kundavtal där den lägre ersättningen (5 % mot 2,5 %) täcker Premiums årsavgift. */
export function premiumBreakEvenDealValue(areas: 1 | 2 | 3 = 1): number {
  return Math.round(ORDER_PRICES.year[areas] / (FINDERS_FEE_RATE_GRUND - FINDERS_FEE_RATE));
}

/** Räkneexempel där dealValue är fakturerat konsult- och projektvärde under 12 månader från tecknat kundavtal. Avgift med Grundprofil och Premium (med tak), besparing och netto efter Premiums årsavgift. */
export function premiumDealExample(dealValue: number, areas: 1 | 2 | 3 = 1) {
  const fee = (rate: number) => Math.min(Math.round(dealValue * rate), FINDERS_FEE_CAP);
  const basicFee = fee(FINDERS_FEE_RATE_GRUND);
  const premiumFee = fee(FINDERS_FEE_RATE);
  const saving = basicFee - premiumFee;
  const annualFee = ORDER_PRICES.year[areas];
  return { dealValue, basicFee, premiumFee, saving, annualFee, net: saving - annualFee };
}
