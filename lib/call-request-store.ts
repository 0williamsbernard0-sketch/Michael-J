import { getSupabaseAdmin } from "@/lib/supabase-admin";

/**
 * Call-request data store — backed by the Supabase `call_requests`
 * table (see migrations/001_call_request_system.sql and
 * migrations/002_call_request_system_update.sql).
 *
 *   create table call_requests (
 *     id uuid primary key default gen_random_uuid(),
 *     email text not null,
 *     reason text not null,
 *     preferred_availability text,
 *     status text not null default 'pending'
 *       check (status in ('pending','scheduled','declined','completed','missed','cancelled')),
 *     scheduled_at timestamptz,
 *     admin_notes text,
 *     created_at timestamptz not null default now(),
 *     updated_at timestamptz not null default now()
 *   );
 *
 * RLS: members can SELECT their own rows directly from the client
 * (same pattern as `messages`), but every write goes through this
 * file via the service-role client — called only from API routes,
 * never from a "use client" component.
 */

export type CallRequestStatus =
  | "pending"
  | "scheduled"
  | "declined"
  | "completed"
  | "missed"
  | "cancelled";

export interface CallRequestRecord {
  id: string;
  email: string;
  reason: string;
  preferredAvailability: string | null;
  status: CallRequestStatus;
  scheduledAt: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

// Supabase rows use snake_case; map to the camelCase shape the rest
// of the app expects, same as lib/admin-store.ts's toSignupRecord.
function toRecord(row: {
  id: string;
  email: string;
  reason: string;
  preferred_availability: string | null;
  status: string;
  scheduled_at: string | null;
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
}): CallRequestRecord {
  return {
    id: row.id,
    email: row.email,
    reason: row.reason,
    preferredAvailability: row.preferred_availability,
    status: row.status as CallRequestStatus,
    scheduledAt: row.scheduled_at,
    adminNotes: row.admin_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Called from POST /api/call-requests (member submission). */
export async function createCallRequest(params: {
  email: string;
  reason: string;
  preferredAvailability?: string | null;
}) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .insert({
      email: params.email,
      reason: params.reason,
      preferred_availability: params.preferredAvailability ?? null,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("createCallRequest failed:", error);
    return null;
  }
  return toRecord(data);
}

/**
 * Not stated verbatim in the brief, but a reasonable reading of
 * "members must not have the ability to call ... whenever they
 * want": block a second request while one is still pending or
 * scheduled, so the admin queue doesn't fill with duplicates from
 * the same member. Completed/declined/missed/cancelled requests
 * don't block a new one.
 */
export async function hasOpenCallRequest(email: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .select("id")
    .ilike("email", email)
    .in("status", ["pending", "scheduled"])
    .limit(1);

  if (error) {
    console.error("hasOpenCallRequest failed:", error);
    // Fail open on a transient read error — don't block a legitimate
    // request because this check itself couldn't run.
    return false;
  }
  return (data?.length ?? 0) > 0;
}

/** For the admin dashboard — everything not yet in a final state. */
export async function listPendingCallRequests(): Promise<CallRequestRecord[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .select()
    .in("status", ["pending", "scheduled"])
    .order("created_at", { ascending: true });

  if (error) {
    console.error("listPendingCallRequests failed:", error);
    return [];
  }
  return data.map(toRecord);
}

export async function scheduleCallRequest(
  id: string,
  scheduledAt: string,
  adminNotes?: string | null
) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .update({ status: "scheduled", scheduled_at: scheduledAt, admin_notes: adminNotes ?? null })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("scheduleCallRequest failed:", error);
    return null;
  }
  return toRecord(data);
}

export async function declineCallRequest(id: string, adminNotes?: string | null) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .update({ status: "declined", admin_notes: adminNotes ?? null })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("declineCallRequest failed:", error);
    return null;
  }
  return toRecord(data);
}

export async function cancelCallRequest(id: string, adminNotes?: string | null) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .update({ status: "cancelled", admin_notes: adminNotes ?? null })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("cancelCallRequest failed:", error);
    return null;
  }
  return toRecord(data);
}

export async function markCallCompleted(id: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .update({ status: "completed" })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("markCallCompleted failed:", error);
    return null;
  }
  return toRecord(data);
}

export async function markCallMissed(id: string) {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("call_requests")
    .update({ status: "missed" })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("markCallMissed failed:", error);
    return null;
  }
  return toRecord(data);
}
