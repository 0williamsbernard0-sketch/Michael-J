"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";

interface CallRequestRecord {
  id: string;
  email: string;
  reason: string;
  preferredAvailability: string | null;
  status: "pending" | "scheduled" | "declined" | "completed" | "missed" | "cancelled";
  scheduledAt: string | null;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

const statusStyles: Record<string, string> = {
  pending: "text-[#B8B2A2] border-white/20",
  scheduled: "text-[#7BC96F] border-[#7BC96F]/40",
};

type Action = "schedule" | "decline" | "cancel" | "complete" | "missed";

export default function AdminCallsPage() {
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [requests, setRequests] = useState<CallRequestRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [scheduleDrafts, setScheduleDrafts] = useState<Record<string, string>>({});

  const fetchRequests = async (secretValue: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/call-requests", {
        headers: { "x-admin-secret": secretValue },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't load call requests.");
        setUnlocked(false);
        sessionStorage.removeItem("mbj_admin_secret");
        return;
      }
      setRequests(data.requests);
      setUnlocked(true);
      sessionStorage.setItem("mbj_admin_secret", secretValue);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-unlock if the admin key was already verified this session —
  // same shared key used by /admin, /admin/proposals and /admin/support.
  useEffect(() => {
    const saved = sessionStorage.getItem("mbj_admin_secret");
    if (saved) {
      setSecret(saved);
      fetchRequests(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    fetchRequests(secret);
  };

  const runAction = async (id: string, action: Action) => {
    setActioningId(id);
    try {
      const body: Record<string, unknown> = { id, action };
      if (action === "schedule") {
        const draft = scheduleDrafts[id];
        if (!draft) {
          alert("Pick a date and time first.");
          return;
        }
        body.scheduledAt = new Date(draft).toISOString();
      }
      const res = await fetch("/api/admin/call-requests/update", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-secret": secret },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        await fetchRequests(secret);
      } else {
        const data = await res.json();
        alert(data.error ?? "Action failed.");
      }
    } finally {
      setActioningId(null);
    }
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
        <Nav />
        <main className="pt-32 pb-20 px-5 flex justify-center">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-2xl mb-2">Admin Access</h1>
            <p className="text-sm text-[#B8B2A2] mb-6">
              Enter the admin key to review call requests.
            </p>
            <form onSubmit={handleUnlock} className="space-y-4">
              <input
                type="password"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                placeholder="Admin key"
                className="w-full rounded-md bg-[#161A20] border border-white/10 px-4 py-3 text-sm outline-none focus:border-[#C9A227]"
              />
              {error && <p className="text-sm text-[#E0716B]">{error}</p>}
              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-md bg-[#C9A227] text-[#12151A] font-semibold py-3 text-sm hover:brightness-110 transition disabled:opacity-60"
              >
                {loading ? "Checking…" : "Enter"}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <main className="pt-28 pb-20 px-5 sm:px-10 max-w-3xl mx-auto">
        <div className="flex items-center gap-6 mb-8 border-b border-white/10 overflow-x-auto">
          <Link
            href="/admin"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Signups
          </Link>
          <Link
            href="/admin/proposals"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Fellowship Proposals
          </Link>
          <Link
            href="/admin/support"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Support Tickets
          </Link>
          <span className="text-sm font-semibold pb-3 border-b-2 border-[#C9A227] text-[#C9A227] whitespace-nowrap">
            Call Requests
          </span>
          <Link
            href="/admin/avatar"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Avatar
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl">Call Requests</h1>
          <button
            onClick={() => fetchRequests(secret)}
            className="text-xs text-[#B8B2A2] hover:text-[#C9A227] transition"
          >
            Refresh
          </button>
        </div>

        {requests.length === 0 ? (
          <p className="text-sm text-[#B8B2A2]">No call requests waiting on a decision.</p>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="rounded-lg border border-white/10 bg-[#161A20] p-4">
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold">{r.email}</p>
                      <span
                        className={`text-[10px] uppercase tracking-wide border rounded px-1.5 py-0.5 ${
                          statusStyles[r.status] ?? "text-[#B8B2A2] border-white/20"
                        }`}
                      >
                        {r.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#B8B2A2] mt-1">{r.reason}</p>
                    {r.preferredAvailability && (
                      <p className="text-[11px] text-[#B8B2A2] mt-1">
                        Preferred availability: {r.preferredAvailability}
                      </p>
                    )}
                    <p className="text-[10px] text-[#B8B2A2] mt-1">
                      Requested {new Date(r.createdAt).toLocaleString()}
                    </p>
                    {r.status === "scheduled" && r.scheduledAt && (
                      <p className="text-[11px] text-[#7BC96F] mt-1">
                        Scheduled: {new Date(r.scheduledAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                </div>

                {r.status === "pending" && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                    <input
                      type="datetime-local"
                      value={scheduleDrafts[r.id] ?? ""}
                      onChange={(e) =>
                        setScheduleDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="rounded-md bg-[#12151A] border border-white/10 px-3 py-2 text-xs outline-none focus:border-[#C9A227]"
                    />
                    <button
                      onClick={() => runAction(r.id, "schedule")}
                      disabled={actioningId === r.id}
                      className="rounded-md bg-[#C9A227] text-[#12151A] font-semibold px-4 py-2 text-xs hover:brightness-110 transition disabled:opacity-60"
                    >
                      Approve &amp; Schedule
                    </button>
                    <button
                      onClick={() => runAction(r.id, "decline")}
                      disabled={actioningId === r.id}
                      className="rounded-md border border-white/20 px-4 py-2 text-xs hover:border-[#E0716B] hover:text-[#E0716B] transition disabled:opacity-60"
                    >
                      Decline
                    </button>
                  </div>
                )}

                {r.status === "scheduled" && (
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/10">
                    <Link
                      href={`/admin/calls/${r.id}`}
                      className="rounded-md bg-[#1F6F6B] text-[#F1ECDF] font-semibold px-4 py-2 text-xs hover:brightness-110 transition"
                    >
                      Start Call (Host)
                    </Link>
                    <input
                      type="datetime-local"
                      value={scheduleDrafts[r.id] ?? ""}
                      onChange={(e) =>
                        setScheduleDrafts((prev) => ({ ...prev, [r.id]: e.target.value }))
                      }
                      className="rounded-md bg-[#12151A] border border-white/10 px-3 py-2 text-xs outline-none focus:border-[#C9A227]"
                    />
                    <button
                      onClick={() => runAction(r.id, "schedule")}
                      disabled={actioningId === r.id}
                      className="rounded-md border border-white/20 px-4 py-2 text-xs hover:border-[#C9A227] hover:text-[#C9A227] transition disabled:opacity-60"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => runAction(r.id, "complete")}
                      disabled={actioningId === r.id}
                      className="rounded-md bg-[#1F6F6B] text-[#F1ECDF] font-semibold px-4 py-2 text-xs hover:brightness-110 transition disabled:opacity-60"
                    >
                      Mark Completed
                    </button>
                    <button
                      onClick={() => runAction(r.id, "missed")}
                      disabled={actioningId === r.id}
                      className="rounded-md border border-white/20 px-4 py-2 text-xs hover:border-[#E0A83B] hover:text-[#E0A83B] transition disabled:opacity-60"
                    >
                      Mark Missed
                    </button>
                    <button
                      onClick={() => runAction(r.id, "cancel")}
                      disabled={actioningId === r.id}
                      className="rounded-md border border-white/20 px-4 py-2 text-xs hover:border-[#E0716B] hover:text-[#E0716B] transition disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
