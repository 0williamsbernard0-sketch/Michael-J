import { NextRequest, NextResponse } from "next/server";
import { listPendingSignups } from "@/lib/admin-store";
import { getSupabaseAdmin } from "@/lib/supabase";

/**
 * Gated by a single shared secret (ADMIN_SECRET env var), not real
 * admin user accounts/roles. Fine to ship with for a small team, but
 * replace with real authenticated admin roles (e.g. a Supabase `is_admin`
 * flag checked server-side) before this panel is your only line of
 * defense on sensitive data — which now includes decrypted PaysafeCard
 * PINs, so treat ADMIN_SECRET as seriously as the DB credentials.
 */
function isAuthorized(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false; // fail closed if not configured
  return req.headers.get("x-admin-secret") === secret;
}

const BUCKET = "paysafecard-vouchers";
const SIGNED_URL_TTL_SECONDS = 60 * 60; // 1 hour — plenty for one review session

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const signups = await listPendingSignups();

  // Turn each voucher's stored storage path into a short-lived signed URL
  // the admin's browser can actually load. Paths are private (bucket is
  // not public), so a bare path is useless to the client.
  const supabase = getSupabaseAdmin();
  const withSignedUrls = await Promise.all(
    signups.map(async (s) => {
      if (s.paymentMethod !== "paysafecard" || !s.vouchers?.length) {
        return s;
      }
      const vouchers = await Promise.all(
        s.vouchers.map(async (v) => {
          const [voucherImageUrl, receiptImageUrl] = await Promise.all([
            v.voucherImagePath
              ? supabase.storage
                  .from(BUCKET)
                  .createSignedUrl(v.voucherImagePath, SIGNED_URL_TTL_SECONDS)
                  .then((r) => r.data?.signedUrl ?? null)
              : null,
            v.receiptImagePath
              ? supabase.storage
                  .from(BUCKET)
                  .createSignedUrl(v.receiptImagePath, SIGNED_URL_TTL_SECONDS)
                  .then((r) => r.data?.signedUrl ?? null)
              : null,
          ]);
          return { ...v, voucherImageUrl, receiptImageUrl };
        })
      );
      return { ...s, vouchers };
    })
  );

  return NextResponse.json({ signups: withSignedUrls });
}
