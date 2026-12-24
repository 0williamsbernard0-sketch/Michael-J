export type PlanKey = "basic" | "premium";

export const PLAN_PRICES: Record<PlanKey, number> = {
  basic: 100,
  premium: 500,
};

// Kept for any code elsewhere still importing the old constant.
export const ANNUAL_PRICE_USD = PLAN_PRICES.basic;

interface PromoDef {
  pct: number; // percent off
  plan: PlanKey; // which plan this code is valid for
}

const PROMO_CODES: Record<string, PromoDef> = {
  DEC50: { pct: 50, plan: "basic" },
  MD070: { pct: 70, plan: "basic" },
  MC07: { pct: 50, plan: "premium" },
};

export function getPrice(code: string | undefined, plan: PlanKey) {
  const basePrice = PLAN_PRICES[plan];
  const key = code?.trim().toUpperCase();

  if (!key) {
    return { valid: true, code: null as string | null, price: basePrice };
  }

  const promo = PROMO_CODES[key];
  if (!promo || promo.plan !== plan) {
    return { valid: false, code: null as string | null, price: basePrice };
  }

  return {
    valid: true,
    code: key as string | null,
    price: Math.round(basePrice * (1 - promo.pct / 100) * 100) / 100,
  };
}
