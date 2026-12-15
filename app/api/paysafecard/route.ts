import { NextRequest, NextResponse } from "next/server";
import { createPendingPaysafecard, NewVoucherInput } from "@/lib/admin-store";
import { encryptPin, isValidPinFormat } from "@/lib/crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sendAdminSignupNotification } from "@/lib/email";
import { getPrice, PlanKey } from "@/lib/promo";

/**
 * Accepts a PaysafeCard signup: one or more vouchers (currency, PIN,
 * voucher image, purchase receipt), uploads the images, encrypts the
 * PINs, and records the signup as "pending_approval" — the same status
 * a NOWPayments signup reaches once its webhook reports "finished".
 *
 * There is no automated payment verification here. Vouchers are verified
 * by an admin directly with PaysafeCard before they approve or reject the
 * signup in /admin (see app/api/admin/update-signup/route.ts, which is
 * unchanged and already payment-method-agnostic).
 *
 * Expects multipart/form-data:
 *   name            string
 *   email           string
 *   plan            "basic" | "premium" (optional — defaults to "basic")
 *   promo           string (optional promo code, for logging only — the
 *                   voucher total submitted is whatever the member says
 *                   their vouchers add up to; there's no server-side
 *                   price enforcement for vouchers the way there is for
 *                   NOWPayments)
 *   voucher_count   string (integer as text)
 *   For i in 0..voucher_count-1:
 *     currency_{i}        "USD" | "EUR"
 *     amount_{i}          string (decimal)
 *     pin_{i}             string (16 digits)
 *     voucher_image_{i}   File (optional)
 *     receipt_image_{i}   File (optional)
 *
 * Env vars required (in addition to the existing Supabase ones):
 *   PAYSAFE_PIN_ENCRYPTION_KEY — see lib/crypto.ts
 */

const MAX_VOUCHERS = 10;
const ALLOWED_CURRENCIES = new Set(["USD", "EUR"]);
const BUCKET = "paysafecard-vouchers";

async function uploadIfPresent(
  supabase: ReturnType<typeof getSupabaseAdmin>,
  file: File | null,
  path: string
): Promise<string | null> {
  if (!file || file.size === 0) return null;
  const arrayBuffer = await file.arrayBuffer();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, Buffer.from(arrayBuffer), { contentType: file.type });
  if (error) {
    throw new Error(`Upload failed for ${path}: ${error.message}`);
  }
  return path;
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();

    const name = (formData.get("name") as string | null)?.trim();
    const email = (formData.get("email") as string | null)?.trim();
    const planRaw = (formData.get("plan") as string | null)?.trim();
    const promo = (formData.get("promo") as string | null)?.trim();
    const voucherCount = parseInt((formData.get("voucher_count") as string | null) ?? "0", 10);

    if (!name || !email) {
      return NextResponse.json({ error: "Name and email are required." }, { status: 400 });
    }
    if (!voucherCount || voucherCount < 1) {
      return NextResponse.json(
        { error: "Add at least one PaysafeCard voucher." },
        { status: 400 }
      );
    }
    if (voucherCount > MAX_VOUCHERS) {
      return NextResponse.json(
        { error: `No more than ${MAX_VOUCHERS} vouchers per signup.` },
        { status: 400 }
      );
    }

    const planKey: PlanKey = planRaw === "premium" ? "premium" : "basic";

    // Used for display/logging only — see the note in the file header.
    // A PaysafeCard signup is trusted on the voucher total the member
    // enters, not on this calculated price, so an invalid promo here
    // doesn't block the signup the way it does for NOWPayments.
    const priced = getPrice(promo, planKey);

    // Validate every voucher BEFORE uploading anything or touching the DB,
    // so a bad voucher #3 doesn't leave orphaned files from #1 and #2.
    const parsedVouchers: {
      currency: "USD" | "EUR";
      amount: number;
      pin: string;
      voucherImage: File | null;
      receiptImage: File | null;
    }[] = [];

    for (let i = 0; i < voucherCount; i++) {
      const currency = formData.get(`currency_${i}`) as string | null;
      const amountRaw = formData.get(`amount_${i}`) as string | null;
      const pin = (formData.get(`pin_${i}`) as string | null)?.trim();

      if (!currency || !ALLOWED_CURRENCIES.has(currency)) {
        return NextResponse.json(
          { error: `Voucher ${i + 1}: choose USD or EUR.` },
          { status: 400 }
        );
      }
      const amount = Number(amountRaw);
      if (!amountRaw || !Number.isFinite(amount) || amount <= 0) {
        return NextResponse.json(
          { error: `Voucher ${i + 1}: enter a valid amount.` },
          { status: 400 }
        );
      }
      if (!pin || !isValidPinFormat(pin)) {
        return NextResponse.json(
          { error: `Voucher ${i + 1}: PIN must be 16 digits.` },
          { status: 400 }
        );
      }

      parsedVouchers.push({
        currency: currency as "USD" | "EUR",
        amount,
        pin,
        voucherImage: formData.get(`voucher_image_${i}`) as File | null,
        receiptImage: formData.get(`receipt_image_${i}`) as File | null,
      });
    }

    const supabase = getSupabaseAdmin();
    const orderId = `mbj-society-psc-${Date.now()}`;

    const vouchers: NewVoucherInput[] = [];
    try {
      for (let i = 0; i < parsedVouchers.length; i++) {
        const v = parsedVouchers[i];
        const voucherImagePath = await uploadIfPresent(
          supabase,
          v.voucherImage,
          `${orderId}/voucher-${i}-image-${Date.now()}`
        );
        const receiptImagePath = await uploadIfPresent(
          supabase,
          v.receiptImage,
          `${orderId}/voucher-${i}-receipt-${Date.now()}`
        );

        vouchers.push({
          currency: v.currency,
          amount: v.amount,
          pinEncrypted: encryptPin(v.pin),
          voucherImagePath,
          receiptImagePath,
        });
      }
    } catch (uploadErr) {
      console.error("PaysafeCard voucher upload failed:", uploadErr);
      return NextResponse.json(
        { error: "Couldn't upload one of your files. Please try again." },
        { status: 500 }
      );
    }

    // NOTE: left as the original 4-arg call so this compiles against your
    // current lib/admin-store.ts. The plan (planKey) and expected price
    // (priced.price) aren't being recorded anywhere yet. Paste
    // lib/admin-store.ts and I'll add `plan` to the signup record so your
    // admin panel can see Standard vs Premium and cross-check the voucher
    // total against the expected price.
    const record = await createPendingPaysafecard(orderId, name, email, vouchers);
    if (!record) {
      return NextResponse.json(
        { error: "Couldn't save your signup. Please try again." },
        { status: 500 }
      );
    }

    // Same notification NOWPayments sends on a "finished" webhook — keeps
    // admins in one inbox regardless of payment method.
    //
    // NOTE: left as the original 3-field call so this compiles against your
    // current lib/email.ts. planKey and priced.price are computed above but
    // not yet included in the notification. Paste lib/email.ts if you want
    // the admin email to show which plan and expected price.
    await sendAdminSignupNotification({ name, email, orderId });

    return NextResponse.json({ order_id: orderId });
  } catch (err) {
    console.error("PaysafeCard signup failed:", err);
    return NextResponse.json({ error: "Server error creating signup." }, { status: 500 });
  }
}
