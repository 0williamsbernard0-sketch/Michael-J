"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import LockGate from "@/components/LockGate";
import { getSupabaseBrowser } from "@/lib/supabase-browser";

interface CallRequestRow {
  id: string;
  reason: string;
  preferred_availability: string | null;
  status: "pending" | "scheduled" | "declined" | "completed" | "missed" | "cancelled";
  scheduled_at: string | null;
  created_at: string;
}

export default function CallsPage() {
  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <main className="pt-28 pb-20 px-5 sm:px-10 max-w-2xl mx-auto">
        <h1 className="font-display text-3xl mb-2">Request a Call</h1>
        <p className="text-sm text-[#B8B2A2] mb-8 leading-relaxed">
          Submit a request to speak with Michael or his team. Every request is reviewed — if
          approved, we'll assign a specific callback date and time and let you know.
        </p>
        <LockGate title="Sign in required" description="Log in to request a call.">
          <CallRequestPanel />
        </LockGate>
      </main>
    </div>
  );
}

function CallRequestPanel() {
  const [requests, setRequests] = useState<CallRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState("");
  const [availability, setAvailability] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Direct client read, scoped by RLS to this member's own rows —
  // same pattern as app/messages/page.tsx.
  const load = async () => {
    const supabase = getSupabaseBrowser();
    const { data } = await supabase
      .from("call_requests")
      .select()
      .order("created_at", { ascending: false });
    setRequests(data ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const openRequest = requests.find((r) => r.status === "pending" || r.status === "scheduled");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/call-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: reason.trim(),
          preferredAvailability: availability.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't submit your request.");
        return;
      }
      setReason("");
      setAvailability("");
      await load();
    } catch {
      setError("Network error — please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <p className="text-sm text-[#B8B2A2]">Loading…</p>;

  return (
    <div className="space-y-8">
      {openRequest ? (
        <div className="rounded-lg border border-[#C9A227]/40 bg-[#161A20] p-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#C9A227] mb-2">
            {openRequest.status === "scheduled" ? "Callback Scheduled" : "Request Pending Review"}
          </p>
          {openRequest.status === "scheduled" && openRequest.scheduled_at ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed">
                Your callback is scheduled for{" "}
                <strong className="text-[#F1ECDF]">
                  {new Date(openRequest.scheduled_at).toLocaleString()}
                </strong>
                . You can join starting 15 minutes before that time.
              </p>
              <Link
                href={`/call/${openRequest.id}`}
                className="inline-block rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-6 py-3 hover:brightness-110 transition"
              >
                Join Call
              </Link>
            </div>
          ) : (
            <p className="text-sm text-[#B8B2A2] leading-relaxed">
              Your request is awaiting review. We'll email you as soon as a decision is made.
            </p>
          )}
        </div>
      ) : (
        <form
          onSubmit={submit}
          className="rounded-lg border border-white/10 bg-[#161A20] p-6 space-y-4"
        >
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#B8B2A2] mb-2">
              Reason for your call
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={4}
              placeholder="What would you like to talk about?"
              className="w-full rounded-md bg-[#12151A] border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#C9A227] resize-none"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#B8B2A2] mb-2">
              Preferred availability (optional)
            </label>
            <input
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="e.g. Weekday evenings, EST"
              className="w-full rounded-md bg-[#12151A] border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#C9A227]"
            />
          </div>
          {error && <p className="text-sm text-[#E0716B]">{error}</p>}
          <button
            type="submit"
            disabled={submitting || !reason.trim()}
            className="w-full rounded-md bg-[#C9A227] text-[#12151A] font-semibold py-3.5 text-xs uppercase tracking-wider hover:brightness-110 transition disabled:opacity-60"
          >
            {submitting ? "Submitting…" : "Submit Call Request"}
          </button>
        </form>
      )}

      {requests.length > 0 && (
        <div>
          <p className="text-xs uppercase tracking-wider text-[#B8B2A2] mb-3">Request History</p>
          <div className="space-y-2">
            {requests.map((r) => (
              <div
                key={r.id}
                className="rounded-md border border-white/10 bg-[#161A20] p-4 text-sm"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="capitalize font-semibold">{r.status}</span>
                  <span className="text-[10px] text-[#B8B2A2]">
                    {new Date(r.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-[#B8B2A2] text-xs">{r.reason}</p>
                {r.scheduled_at && (
                  <p className="text-[#C9A227] text-xs mt-1">
                    Scheduled: {new Date(r.scheduled_at).toLocaleString()}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
