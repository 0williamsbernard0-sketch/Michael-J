"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Nav from "@/components/Nav";
import CallRoom from "@/components/CallRoom";

interface TokenResponse {
  token: string;
  url: string;
  roomName: string;
}

export default function AdminCallPage() {
  const params = useParams<{ id: string }>();
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [data, setData] = useState<TokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [left, setLeft] = useState(false);

  const fetchToken = async (secretValue: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/admin/calls/${params.id}/token`, {
        headers: { "x-admin-secret": secretValue },
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Couldn't start this call.");
        setUnlocked(false);
        sessionStorage.removeItem("mbj_admin_secret");
        return;
      }
      setData(json);
      setUnlocked(true);
      sessionStorage.setItem("mbj_admin_secret", secretValue);
    } catch {
      setError("Network error — please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem("mbj_admin_secret");
    if (saved) {
      setSecret(saved);
      fetchToken(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    fetchToken(secret);
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
        <Nav />
        <main className="pt-32 pb-20 px-5 flex justify-center">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-2xl mb-2">Admin Access</h1>
            <p className="text-sm text-[#B8B2A2] mb-6">Enter the admin key to start this call.</p>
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
      <main className="pt-28 pb-20 px-5 sm:px-10 max-w-2xl mx-auto">
        <Link
          href="/admin/calls"
          className="text-xs text-[#B8B2A2] hover:text-[#C9A227] transition mb-6 inline-block"
        >
          ← Back to Call Requests
        </Link>
        <h1 className="font-display text-2xl mb-2">Host Call</h1>
        <p className="text-xs text-[#B8B2A2] mb-6 leading-relaxed">
          Your real camera and mic feed this room as "host" — the Colab avatar worker reads this
          feed to drive the avatar. The member sees only the avatar, never this raw feed. Face the
          camera with your mouth closed before the worker connects, same as the notebook instructs.
        </p>

        {left ? (
          <p className="text-sm text-[#B8B2A2]">You left the call.</p>
        ) : error ? (
          <p className="text-sm text-[#E0716B]">{error}</p>
        ) : !data ? (
          <p className="text-sm text-[#B8B2A2]">Connecting…</p>
        ) : (
          <CallRoom
            isHost
            token={data.token}
            url={data.url}
            myLabel="Host (your real feed)"
            remoteIdentities={["member"]}
            onLeave={() => setLeft(true)}
          />
        )}
      </main>
    </div>
  );
}