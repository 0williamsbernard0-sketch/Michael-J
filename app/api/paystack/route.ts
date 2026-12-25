// app/api/paystack/route.ts
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { name, email, plan, promo } = await req.json();
  
  const price = /* look up price same way nowpayments route does */;

  const res = await fetch("https://api.paystack.co/transaction/initialize", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      amount: Math.round(price * 100), // Paystack expects the smallest unit
      currency: "USD",
      callback_url: `${process.env.NEXT_PUBLIC_SITE_URL}/signup/callback`,
      metadata: { name, plan, promo },
    }),
  });

  const data = await res.json();
  if (!data.status) {
    return NextResponse.json({ error: data.message }, { status: 400 });
  }
  return NextResponse.json({ authorization_url: data.data.authorization_url });
}