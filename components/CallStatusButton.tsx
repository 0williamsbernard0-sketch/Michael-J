"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

type CallStatus = "none" | "pending" | "scheduled";

interface CallStatusState {
  id: string | null;
  status: CallStatus;
  scheduledAt: string | null;
}

/**
 * Quick-glance call status for the dashboard, so a member doesn't have
 * to remember /calls exists. Reads the member's own open request
 * directly (RLS-scoped to their email), same pattern as
 * app/calls/page.tsx.
 *
 * Once scheduled, this links straight to /call/[id] (the live room) —
 * /api/calls/[id]/token enforces the actual join window (15 min
 * before scheduled_at through 2 hours after), so tapping this early
 * just shows that page's "not time yet" message rather than failing
 * silently.
 */
export default function CallStatusButton() {
  const [state, setState] = useState<CallStatusState | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const supabase = getSupabaseBrowser();
      const { data } = await supabase
        .from("call_requests")
        .select("id, status, scheduled_at")
        .in("status", ["pending", "scheduled"])
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cancelled) return;
      setState(
        data
          ? { id: data.id, status: data.status as CallStatus, scheduledAt: data.scheduled_at }
          : { id: null, status: "none", scheduledAt: null }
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
  const href = state.status === "scheduled" && state.id ? `/call/${state.id}` : "/calls";

  return (
    <Link
      href={href}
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
