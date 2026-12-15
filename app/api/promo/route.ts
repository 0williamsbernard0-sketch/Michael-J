import { NextRequest, NextResponse } from "next/server";
import { getPrice, PlanKey } from "@/lib/promo";

export async function POST(req: NextRequest) {
  try {
    const { code, plan } = await req.json();

    const planKey: PlanKey = plan === "premium" ? "premium" : "basic";

    const r = getPrice(code, planKey);
    if (!r.valid || !r.code) {
      return NextResponse.json({ error: "Invalid promo code." }, { status: 400 });
    }
    return NextResponse.json({ code: r.code, price: r.price, plan: planKey });
  } catch {
    return NextResponse.json({ error: "Could not check code." }, { status: 500 });
  }
}
