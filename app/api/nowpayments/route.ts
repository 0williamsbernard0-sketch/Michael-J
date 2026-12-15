import { NextRequest, NextResponse } from "next/server";
import { createAwaitingPayment } from "@/lib/admin-store";
import { getPrice, PlanKey } from "@/lib/promo";

/**
 * Creates a NOWPayments invoice for the MBJ Society plan the user picked:
 * Standard ($100/yr) or Premium ($500/yr), less any valid promo code for
 * that plan (e.g. DEC50/MD03 for Standard, MC07 for Premium).
 * The price is always calculated here on the server from lib/promo.ts,
 * never taken from the client.
 *
 * Env vars required (set in .env.local / your hosting provider):
 *   NOWPAYMENTS_API_KEY   — from your NOWPayments dashboard
 *   NEXT_PUBLIC_SITE_URL  — e.g. https://mbjsociety.com
 */

const NOWPAYMENTS_API_URL = "https://api.nowpayments.io/v1";

export async function POST(req: NextRequest) {
  try {
    const { name, email, plan, promo } = await req.json();

    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }

    const planKey: PlanKey = plan === "premium" ? "premium" : "basic";

    const priced = getPrice(promo, planKey);
    if (!priced.valid) {
      return NextResponse.json({ error: "Invalid promo code." }, { status: 400 });
    }

    const apiKey = process.env.NOWPAYMENTS_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Payments are not configured yet. Set NOWPAYMENTS_API_KEY." },
        { status: 500 }
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
    const orderId = `mbj-society-${Date.now()}`;
    const planLabel = planKey === "premium" ? "Premium" : "Standard";

    const res = await fetch(`${NOWPAYMENTS_API_URL}/invoice`, {
      method: "POST",
      headers: {
        "x-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        price_amount: priced.price,
        price_currency: "usd",
        order_id: orderId,
        order_description: `MBJ Society — ${planLabel} Annual Membership (${email})${
          priced.code ? ` [promo ${priced.code}]` : ""
        }`,
        success_url: `${siteUrl}/account?payment=success`,
        cancel_url: `${siteUrl}/signup?payment=cancelled`,
        ipn_callback_url: `${siteUrl}/api/nowpayments/webhook`,
      }),
    });

    if (!res.ok) {
      const details = await res.text();
      return NextResponse.json(
        { error: "Couldn't create invoice.", details },
        { status: res.status }
      );
    }

    const data = await res.json();

    // Record the signup as "awaiting_payment" so the webhook can flip it
    // to "pending_approval" once NOWPayments confirms payment, and so the
    // admin panel / login route have a record to work with. See the
    // warning at the top of lib/admin-store.ts before relying on this in
    // production.
    //
    // NOTE: left as the original 3-arg call so this compiles against your
    // current lib/admin-store.ts. That means the plan isn't being recorded
    // anywhere yet — your admin panel can't tell Standard from Premium
    // signups. Paste lib/admin-store.ts and I'll add a `plan` field to the
    // signup record and this call.
    await createAwaitingPayment(orderId, name, email);

    return NextResponse.json({ invoice_url: data.invoice_url, order_id: orderId });
  } catch (err) {
    return NextResponse.json({ error: "Server error creating invoice." }, { status: 500 });
  }
}
