"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type CallStatus = "none" | "pending" | "scheduled";

interface CallStatusState {
  status: CallStatus;
  scheduledAt: string | null;
}

/**
 * Quick-glance call status for the dashboard, so a member doesn't have
 * to remember /calls exists. Reads the member's own open request
 * directly (RLS-scoped to their email), same pattern as
 * app/calls/page.tsx.
 *
 * IMPORTANT: this only links through to the status page — it is NOT
 * a "join the call" control. There's no live video room yet (that's
 * the LiveKit piece, still unbuilt), so there is nothing to join.
 * Once that exists, this is the component to extend: add a "Join
 * Now" state that replaces the label/link below, active only inside
 * a short window around `scheduledAt` (e.g. ±5 minutes), pointing at
 * the actual call room route instead of /calls.
 */
export default function CallStatusButton() {
  const [state, setState] = useState<CallStatusState | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase
        .from("call_requests")
        .select("status, scheduled_at")
        .in("status", ["pending", "scheduled"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      setState(
        data
          ? { status: data.status as CallStatus, scheduledAt: data.scheduled_at }
          : { status: "none", scheduledAt: null }
      );
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Avoid a flash of the wrong state before the fetch resolves.
  if (!state) return null;

  const label =
    state.status === "scheduled" && state.scheduledAt
      ? `Call Scheduled — ${new Date(state.scheduledAt).toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
        })}`
      : state.status === "pending"
      ? "Call Request Pending"
      : "Request a Call";

  const isActive = state.status !== "none";

  return (
    <Link
      href="/calls"
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold uppercase tracking-wider transition ${
        isActive
          ? "border-[#C9A227]/60 text-[#C9A227] hover:bg-[#C9A227]/10"
          : "border-white/20 text-[#F1ECDF] hover:border-[#C9A227] hover:text-[#C9A227]"
      }`}
    >
      <span aria-hidden="true">📞</span>
      {label}
    </Link>
  );
}
