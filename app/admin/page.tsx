"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";

interface VoucherInfo {
  id: string;
  currency: "USD" | "EUR";
  amount: number;
  pin: string;
  voucherImageUrl: string | null;
  receiptImageUrl: string | null;
  createdAt: string;
}

interface SignupRecord {
  id: string;
  name: string;
  email: string;
  status: string;
  paymentMethod: "nowpayments" | "paysafecard";
  createdAt: string;
  vouchers?: VoucherInfo[];
}

const statusStyles: Record<string, string> = {
  awaiting_payment: "text-[#B8B2A2] border-white/20",
  waiting: "text-[#B8B2A2] border-white/20",
  confirming: "text-[#C9A227] border-[#C9A227]/40",
  partially_paid: "text-[#E0A83B] border-[#E0A83B]/40",
  pending_approval: "text-[#7BC96F] border-[#7BC96F]/40",
  failed: "text-[#E0716B] border-[#E0716B]/40",
  expired: "text-[#E0716B] border-[#E0716B]/40",
};

function formatMoney(amount: number, currency: "USD" | "EUR") {
  const symbol = currency === "USD" ? "$" : "€";
  return `${symbol}${amount.toFixed(2)}`;
}

/** Sums each voucher's amount per currency — never mixes USD and EUR into one number. */
function totalsByCurrency(vouchers: VoucherInfo[]) {
  const totals = new Map<string, number>();
  for (const v of vouchers) {
    totals.set(v.currency, (totals.get(v.currency) ?? 0) + v.amount);
  }
  return Array.from(totals.entries()).map(([currency, amount]) =>
    formatMoney(amount, currency as "USD" | "EUR")
  );
}

function VoucherReview({ vouchers }: { vouchers: VoucherInfo[] }) {
  const [revealedPins, setRevealedPins] = useState<Set<string>>(new Set());

  const togglePin = (id: string) => {
    setRevealedPins((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="mt-3 border-t border-white/10 pt-3 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-[#C9A227]">
          PaysafeCard — {vouchers.length} voucher{vouchers.length === 1 ? "" : "s"}
        </p>
        <p className="text-xs text-[#B8B2A2]">
          Total submitted: {totalsByCurrency(vouchers).join(" + ")}
        </p>
      </div>

      {vouchers.map((v, i) => {
        const revealed = revealedPins.has(v.id);
        return (
          <div
            key={v.id}
            className="rounded-md bg-[#12151A] border border-white/10 p-3 text-xs space-y-2"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold">
                Voucher {i + 1} — {formatMoney(v.amount, v.currency)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[#B8B2A2]">PIN:</span>
              <code className="tracking-widest">
                {revealed ? v.pin : "•".repeat(16)}
              </code>
              <button
                type="button"
                onClick={() => togglePin(v.id)}
                className="text-[11px] text-[#C9A227] hover:underline"
              >
                {revealed ? "Hide" : "Reveal"}
              </button>
            </div>

            <div className="flex gap-4">
              {v.voucherImageUrl ? (
                <a
                  href={v.voucherImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C9A227] hover:underline"
                >
                  View voucher image
                </a>
              ) : (
                <span className="text-[#B8B2A2]">No voucher image</span>
              )}
              {v.receiptImageUrl ? (
                <a
                  href={v.receiptImageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#C9A227] hover:underline"
                >
                  View receipt
                </a>
              ) : (
                <span className="text-[#B8B2A2]">No receipt</span>
              )}
            </div>
          </div>
        );
      })}

      <p className="text-[10px] text-[#B8B2A2]">
        Verify each PIN with PaysafeCard directly before approving. Submitted PINs, images, and
        receipts are not proof of payment on their own.
      </p>
    </div>
  );
}

export default function AdminPage() {
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [signups, setSignups] = useState<SignupRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const fetchSignups = async (secretValue: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/pending-signups", {
        headers: { "x-admin-secret": secretValue },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Couldn't load signups.");
        setUnlocked(false);
        sessionStorage.removeItem("mbj_admin_secret");
        return;
      }
      setSignups(data.signups);
      setUnlocked(true);
      sessionStorage.setItem("mbj_admin_secret", secretValue);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Auto-unlock if we already verified the key earlier this session
  // (e.g. coming here from the Proposals or Support tab).
  useEffect(() => {
    const saved = sessionStorage.getItem("mbj_admin_secret");
    if (saved) {
      setSecret(saved);
      fetchSignups(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    fetchSignups(secret);
  };

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setActioningId(id);
    try {
      const res = await fetch("/api/admin/update-signup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify({ id, action }),
      });
      if (res.ok) {
        setSignups((prev) => prev.filter((s) => s.id !== id));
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
              Enter the admin key to review pending signups.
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
          <span className="text-sm font-semibold pb-3 border-b-2 border-[#C9A227] text-[#C9A227] whitespace-nowrap">
            Signups
          </span>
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
          <Link
            href="/admin/calls"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Call Requests
          </Link>
          <Link
            href="/admin/avatar"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Avatar
          </Link>
        </div>

        <div className="flex items-center justify-between mb-8">
          <h1 className="font-display text-3xl">Pending Signups</h1>
          <button
            onClick={() => fetchSignups(secret)}
            className="text-xs text-[#B8B2A2] hover:text-[#C9A227] transition"
          >
            Refresh
          </button>
        </div>

        {signups.length === 0 ? (
          <p className="text-sm text-[#B8B2A2]">No signups waiting on approval right now.</p>
        ) : (
          <div className="space-y-3">
            {signups.map((s) => {
              const isPaysafe = s.paymentMethod === "paysafecard";
              const isExpanded = expandedId === s.id;
              return (
                <div
                  key={s.id}
                  className="rounded-lg border border-white/10 bg-[#161A20] p-4"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold">{s.name}</p>
                        <span
                          className={`text-[10px] uppercase tracking-wide border rounded px-1.5 py-0.5 ${
                            statusStyles[s.status] ?? "text-[#B8B2A2] border-white/20"
                          }`}
                        >
                          {s.status.replace(/_/g, " ")}
                        </span>
                        <span className="text-[10px] uppercase tracking-wide border border-white/20 rounded px-1.5 py-0.5 text-[#B8B2A2]">
                          {isPaysafe ? "PaysafeCard" : "NOWPayments"}
                        </span>
                      </div>
                      <p className="text-xs text-[#B8B2A2]">{s.email}</p>
                      <p className="text-[10px] text-[#B8B2A2] mt-1">
                        Started {new Date(s.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <div className="flex gap-2 shrink-0 items-center">
                      {isPaysafe && (
                        <button
                          onClick={() => setExpandedId(isExpanded ? null : s.id)}
                          className="rounded-md border border-white/20 px-3 py-2 text-xs hover:border-[#C9A227] hover:text-[#C9A227] transition"
                        >
                          {isExpanded ? "Hide details" : "Review vouchers"}
                        </button>
                      )}
                      <button
                        onClick={() => handleAction(s.id, "approve")}
                        disabled={actioningId === s.id}
                        className="rounded-md bg-[#C9A227] text-[#12151A] font-semibold px-4 py-2 text-xs hover:brightness-110 transition disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => handleAction(s.id, "reject")}
                        disabled={actioningId === s.id}
                        className="rounded-md border border-white/20 px-4 py-2 text-xs hover:border-[#E0716B] hover:text-[#E0716B] transition disabled:opacity-60"
                      >
                        Reject
                      </button>
                    </div>
                  </div>

                  {isPaysafe && isExpanded && s.vouchers && (
                    <VoucherReview vouchers={s.vouchers} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
