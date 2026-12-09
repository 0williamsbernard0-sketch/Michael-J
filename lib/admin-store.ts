import { getSupabaseAdmin } from "@/lib/supabase";
import { decryptPin } from "@/lib/crypto";

/**
 * Signup data store — backed by the Supabase `signups` table, plus
 * (for PaysafeCard signups) the `paysafecard_vouchers` table.
 * Table schema: see sql/add_paysafecard.sql for the migration, and the
 * original `signups` table comment below for what was already there.
 *
 *   create table signups (
 *     id text primary key,              -- NOWPayments order_id, or our
 *                                        -- own "mbj-society-psc-..." id
 *                                        -- for PaysafeCard signups
 *     name text not null,
 *     email text not null,
 *     status text not null default 'awaiting_payment',
 *     payment_method text not null default 'nowpayments',   -- NEW
 *     expires_at timestamptz,           -- set to now() + 1 year on approval
 *     coupon_balance integer not null default 0,
 *     created_at timestamptz default now()
 *   );
 *
 * RLS is enabled with a deny-all policy, so every function here goes
 * through the service-role client (getSupabaseAdmin), which bypasses
 * RLS. That's why this file must only ever be imported from server
 * code (API routes) — never from a "use client" component.
 */

export type SignupStatus =
  | "awaiting_payment"
  | "waiting"
  | "confirming"
  | "partially_paid"
  | "pending_approval"
  | "failed"
  | "expired"
  | "approved"
  | "rejected";

export type PaymentMethod = "nowpayments" | "paysafecard";

export interface VoucherRecord {
  id: string;
  currency: "USD" | "EUR";
  amount: number;
  /** Decrypted PIN — only ever populated server-side, for an authorized admin request. */
  pin: string;
  voucherImagePath: string | null;
  receiptImagePath: string | null;
  createdAt: string;
}

export interface SignupRecord {
  id: string;
  name: string;
  email: string;
  status: SignupStatus;
  paymentMethod: PaymentMethod;
  createdAt: string;
  /** Only present when paymentMethod === 'paysafecard' and fetched via listPendingSignups(). */
  vouchers?: VoucherRecord[];
}

// Supabase rows use snake_case; map to the camelCase shape the rest
// of the app already expects.
function toSignupRecord(row: {
  id: string;
  name: string;
  email: string;
  status: string;
  payment_method?: string;
  created_at: string;
}): SignupRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    status: row.status as SignupStatus,
    paymentMethod: (row.payment_method as PaymentMethod) ?? "nowpayments",
    createdAt: row.created_at,
  };
}

/** Called right after a NOWPayments invoice is created (signup started, not yet paid). */
export async function createAwaitingPayment(id: string, name: string, email: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("signups")
    .insert({ id, name, email, status: "awaiting_payment", payment_method: "nowpayments" })
    .select()
    .single();

  if (error) {
    console.error("createAwaitingPayment failed:", error);
    return null;
  }
  return toSignupRecord(data);
}

export interface NewVoucherInput {
  currency: "USD" | "EUR";
  amount: number;
  /** Already-encrypted (lib/crypto.ts encryptPin) — never pass a plaintext PIN here. */
  pinEncrypted: string;
  voucherImagePath: string | null;
  receiptImagePath: string | null;
}

/**
 * Called once a PaysafeCard signup's voucher(s) are received.
 *
 * Unlike NOWPayments, there's no automated payment confirmation for a
 * voucher — the admin verifies each PIN with PaysafeCard themselves. So
 * this goes straight to "pending_approval" (same status NOWPayments
 * signups land in once the webhook sees "finished"), which is what makes
 * it show up in /admin next to everyone else waiting on a decision.
 */
export async function createPendingPaysafecard(
  id: string,
  name: string,
  email: string,
  vouchers: NewVoucherInput[]
) {
  const supabase = getSupabaseAdmin();

  const { data: signupRow, error: signupError } = await supabase
    .from("signups")
    .insert({
      id,
      name,
      email,
      status: "pending_approval",
      payment_method: "paysafecard",
    })
    .select()
    .single();

  if (signupError) {
    console.error("createPendingPaysafecard: signup insert failed:", signupError);
    return null;
  }

  const { error: voucherError } = await supabase.from("paysafecard_vouchers").insert(
    vouchers.map((v) => ({
      signup_id: id,
      currency: v.currency,
      amount: v.amount,
      pin_encrypted: v.pinEncrypted,
      voucher_image_path: v.voucherImagePath,
      receipt_image_path: v.receiptImagePath,
    }))
  );

  if (voucherError) {
    console.error("createPendingPaysafecard: voucher insert failed:", voucherError);
    // The signup row exists but with no vouchers attached — surface this
    // distinctly so the caller can decide whether to roll back / alert.
    return null;
  }

  return toSignupRecord(signupRow);
}

/**
 * Called by the webhook on EVERY IPN callback, for every payment status
 * (waiting, confirming, partially_paid, finished, failed, expired).
 * Won't clobber a decision an admin already made (approved/rejected) —
 * once you've acted on a signup, late or duplicate IPNs can't reopen it.
 *
 * NOWPayments-only — PaysafeCard signups never go through this function.
 *
 * Returns `changed: true` only when the status actually moved, so the
 * webhook can avoid re-sending admin notification emails on retries.
 */
export async function upsertSignupStatus(id: string, newStatus: SignupStatus) {
  const supabase = getSupabaseAdmin();

  const { data: existing, error: fetchError } = await supabase
    .from("signups")
    .select()
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    console.error("upsertSignupStatus fetch failed:", fetchError);
    return { record: null as SignupRecord | null, changed: false };
  }
  if (!existing) {
    console.error("upsertSignupStatus: no signup row for id", id);
    return { record: null as SignupRecord | null, changed: false };
  }
  if (existing.status === "approved" || existing.status === "rejected") {
    return { record: toSignupRecord(existing), changed: false };
  }
  if (existing.status === newStatus) {
    return { record: toSignupRecord(existing), changed: false };
  }

  const { data, error } = await supabase
    .from("signups")
    .update({ status: newStatus })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("upsertSignupStatus update failed:", error);
    return { record: null as SignupRecord | null, changed: false };
  }
  return { record: toSignupRecord(data), changed: true };
}

/**
 * For the admin panel — everyone NOT yet decided on, at any payment state,
 * across both payment methods. PaysafeCard signups come back with their
 * `vouchers` array populated (PINs decrypted) so the admin can review and
 * verify them with PaysafeCard before deciding.
 */
export async function listPendingSignups(): Promise<SignupRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("signups")
    .select()
    .not("status", "in", "(approved,rejected)")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("listPendingSignups failed:", error);
    return [];
  }

  const records = data.map(toSignupRecord);
  const paysafeIds = records.filter((r) => r.paymentMethod === "paysafecard").map((r) => r.id);

  if (paysafeIds.length === 0) {
    return records;
  }

  const { data: vouchers, error: voucherError } = await supabase
    .from("paysafecard_vouchers")
    .select()
    .in("signup_id", paysafeIds)
    .order("created_at", { ascending: true });

  if (voucherError) {
    console.error("listPendingSignups: voucher fetch failed:", voucherError);
    return records; // still return signups; admin UI should handle missing vouchers gracefully
  }

  const bySignupId = new Map<string, VoucherRecord[]>();
  for (const row of vouchers ?? []) {
    let pin: string;
    try {
      pin = decryptPin(row.pin_encrypted);
    } catch (err) {
      console.error("listPendingSignups: failed to decrypt a PIN for signup", row.signup_id, err);
      pin = "(could not decrypt — check PAYSAFE_PIN_ENCRYPTION_KEY)";
    }
    const list = bySignupId.get(row.signup_id) ?? [];
    list.push({
      id: row.id,
      currency: row.currency,
      amount: Number(row.amount),
      pin,
      voucherImagePath: row.voucher_image_path,
      receiptImagePath: row.receipt_image_path,
      createdAt: row.created_at,
    });
    bySignupId.set(row.signup_id, list);
  }

  return records.map((r) =>
    r.paymentMethod === "paysafecard" ? { ...r, vouchers: bySignupId.get(r.id) ?? [] } : r
  );
}

/**
 * Approving a signup now also grants exactly one year of active
 * membership from this moment — expires_at drives both the coupon
 * system (lib/coupon-store.ts) and any future renewal logic.
 *
 * Identical for both payment methods — approval is approval regardless
 * of how the person paid.
 */
export async function approveSignup(id: string) {
  const supabase = getSupabaseAdmin();
  const expiresAt = new Date();
  expiresAt.setFullYear(expiresAt.getFullYear() + 1);

  const { data, error } = await supabase
    .from("signups")
    .update({ status: "approved", expires_at: expiresAt.toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("approveSignup failed:", error);
    return null;
  }
  return toSignupRecord(data);
}

export async function rejectSignup(id: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("signups")
    .update({ status: "rejected" })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("rejectSignup failed:", error);
    return null;
  }
  return toSignupRecord(data);
}

/** For login — most recent signup for this email, regardless of status. */
export async function findLatestSignupByEmail(email: string): Promise<SignupRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("signups")
    .select()
    .ilike("email", email)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("findLatestSignupByEmail failed:", error);
    return null;
  }
  return data ? toSignupRecord(data) : null;
}
