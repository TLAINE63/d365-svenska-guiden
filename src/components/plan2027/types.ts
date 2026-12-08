import type { ReactNode } from "react";
import type { Initiative, InitiativeType, Phase, PlanItem, PlanState, SaveInput, SystemEntry } from "@/lib/plan2027/model";
import type { PlanFacts } from "@/lib/plan2027/previewScenarios";

/** Arbetsytans fem ingångar. Vyn ligger i adressen (?vy=), så att den går att länka till och backa från. */
export type PlanView = "oversikt" | "verksamhet" | "initiativ" | "sparat" | "underlag";
export const PLAN_VIEWS: { value: PlanView; label: string }[] = [
  { value: "oversikt", label: "Översikt" },
  { value: "verksamhet", label: "Min verksamhet" },
  { value: "initiativ", label: "Initiativ" },
  { value: "sparat", label: "Sparat" },
  { value: "underlag", label: "Underlag" },
];

/**
 * Allt arbetsytan får göra med planen. Arbetsytan känner inte till lagringen: förhandsvisningen ger den ett
 * isolerat testtillstånd och den publicerade sidan kan senare ge den planens ordinarie sparfunktioner.
 */
export interface PlanActions {
  saveItem: (input: SaveInput, initiativeId?: string | null) => void;
  removeItem: (id: string) => void;
  updateItem: (id: string, patch: Partial<Pick<PlanItem, "relation" | "shortlisted" | "origin">>) => void;
  moveItem: (id: string, initiativeId: string | null) => void;
  createInitiative: (title: string, type?: InitiativeType) => string;
  updateInitiative: (id: string, patch: { title?: string; type?: InitiativeType; phase?: Phase }) => void;
  deleteInitiative: (id: string) => void;
  removeArtifact: (id: string) => void;
  linkArtifact: (id: string, initiativeIds: string[]) => void;
  upsertSystem: (entry: Omit<SystemEntry, "updatedAt" | "id"> & { id?: string }) => void;
  removeSystem: (id: string) => void;
  clear: () => void;
}

export interface PlanWorkspaceProps {
  plan: PlanState;
  facts: PlanFacts;
  actions: PlanActions;
  /** Ingången till den befintliga rådgivningen för ett initiativ. */
  adviceSlot?: (initiative: Initiative) => ReactNode;
  /** Ingången till de befintliga frågorna om verksamheten. */
  questionsSlot?: ReactNode;
}
