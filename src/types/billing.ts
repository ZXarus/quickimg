import type { Plan } from "./image";
export type { Plan } from "./image";

export interface PlanLimits {
  maxFileSizeMb: number;
  maxFilesPerBatch: number;
  historyLimit: number | null;
  shareExpiryHours: number;
  storageDays: number;
}

export interface PlanConfig {
  id: Plan;
  name: string;
  price: number;
  limits: PlanLimits;
}
