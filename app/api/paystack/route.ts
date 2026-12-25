// app/api/paystack/route.ts
import { NextResponse } from "next/server";
import { getPrice, PlanKey } from "@/lib/promo";

async function getUsdToNgnRate(): Promise<number> {
  const res = await fetch("https://api.exchangerate-api.com/v4/latest/USD");
  const data = await res.json();
  return data.rates.NGN;
}

export async function POST(req: Request) {
  const { name, email, plan, promo } = await req.json();

  if (!name || !email || !plan) {
    return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
  }

  const planKey: PlanKey = plan === "premium" ? "premium" : "basic";
  const { price: priceUsd, code } = getPrice(promo, planKey);

  const rate = await getUsdToNgnRate();
  const priceNgn = Math.round(priceUsd * rate * 100) / 100;

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(priceNgn * 100), // kobo
      currency: "NGN",
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/signup/callback`,
      metadata: { name, plan: planKey, promo: code, priceUsd, exchangeRate: rate },
    }),
  });

  const data = await res.json();

  if (!data.status) {
    return NextResponse.json({ error: data.message || "Couldn't start checkout." }, { status: 400 });
  }

  return NextResponse.json({ authorization_url: data.data.authorization_url });
}