// app/api/paystack/route.ts
import { NextResponse } from "next/server";
import { getPrice, PlanKey } from "@/lib/promo";

export async function POST(req: Request) {
  const { name, email, plan, promo } = await req.json();

  if (!name || !email || !plan) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const planKey: PlanKey = plan === "premium" ? "premium" : "basic";

  // Re-derive the price server-side from the plan + promo code rather
  // than trusting a price sent from the browser.
  const { price, code } = getPrice(promo, planKey);

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(price * 100), // Paystack expects the smallest unit (cents)
      currency: "USD",
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/signup/callback`,
      metadata: { name, plan: planKey, promo: code },
    }),
  });

  const data = await res.json();

  if (!data.status) {
    return NextResponse.json({ error: data.message || "Couldn't start checkout." }, { status: 400 });
  }

  return NextResponse.json({ authorization_url: data.data.authorization_url });
}