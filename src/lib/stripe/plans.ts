import type { Plan, PlanConfig } from "@/types/billing";

export const PLANS: Record<Plan, PlanConfig> = {
  free: {
    id: "free",
    name: "Free",
    price: 0,
    limits: {
      maxFileSizeMb: 10,
      maxFilesPerBatch: 5,
      historyLimit: 10,
      shareExpiryHours: 24,
      storageDays: 7,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    price: 12,
    limits: {
      maxFileSizeMb: 50,
      maxFilesPerBatch: 50,
      historyLimit: null, // unlimited
      shareExpiryHours: 168,
      storageDays: 30,
    },
  },
};

export function getPlanLimits(plan: Plan) {
  // PLANS always has both keys — non-null assertion is safe here
  return PLANS[plan]!.limits;
}
