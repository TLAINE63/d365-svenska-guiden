/**
 * Ren beräkning av löpande agentkostnad: volym per månad × Microsofts uppskattade
 * Copilot Credits per uppgift. Inga egna antaganden om förbrukning läggs till.
 */
import { AGENT_CREDITS, USD_PER_CREDIT, type AgentCredit, type Complexity } from "@/data/agentCredits";

export interface AgentVolume { key: string; perMonth: number; complexity: Complexity }
export interface AgentCostLine { agent: AgentCredit; perMonth: number; complexity: Complexity; minCredits: number; maxCredits: number }
export interface AgentCostResult {
  lines: AgentCostLine[];
  minCredits: number; maxCredits: number;
  minUsdMonth: number; maxUsdMonth: number;
  minUsdYear: number; maxUsdYear: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;
/** Negativa, tomma och ogiltiga volymer räknas som noll; decimaler avrundas nedåt. */
export const cleanVolume = (n: unknown) => { const v = Math.floor(Number(n)); return Number.isFinite(v) && v > 0 ? v : 0; };

/** Credits per uppgift inklusive eventuellt tillkommande moment (t.ex. dokumenttolkning). */
export function creditsPerTask(agent: AgentCredit, complexity: Complexity): [number, number] {
  const [min, max] = agent.ranges[complexity];
  const extra = agent.addOn?.[complexity] ?? 0;
  return [min + extra, max + extra];
}

export function agentCost(volumes: AgentVolume[], usdPerCredit = USD_PER_CREDIT): AgentCostResult {
  const lines: AgentCostLine[] = [];
  for (const v of volumes) {
    const agent = AGENT_CREDITS.find((a) => a.key === v.key);
    const perMonth = cleanVolume(v.perMonth);
    if (!agent || perMonth === 0) continue;
    const [min, max] = creditsPerTask(agent, v.complexity);
    lines.push({ agent, perMonth, complexity: v.complexity, minCredits: min * perMonth, maxCredits: max * perMonth });
  }
  const minCredits = lines.reduce((s, l) => s + l.minCredits, 0);
  const maxCredits = lines.reduce((s, l) => s + l.maxCredits, 0);
  return {
    lines, minCredits, maxCredits,
    minUsdMonth: round2(minCredits * usdPerCredit), maxUsdMonth: round2(maxCredits * usdPerCredit),
    minUsdYear: round2(minCredits * usdPerCredit * 12), maxUsdYear: round2(maxCredits * usdPerCredit * 12),
  };
}

/** Kronor endast när besökaren själv har angett en växelkurs; annars null. */
export const usdToSek = (usd: number, rate: number | null) => (rate && rate > 0 ? Math.round(usd * rate) : null);
