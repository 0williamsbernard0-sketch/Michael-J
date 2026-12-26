"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Nav from "@/components/Nav";
import { fetchAvatarConfig, uploadAvatarConfig, type AvatarConfigView } from "@/lib/admin-avatar-upload";

export default function AdminAvatarPage() {
  const [secret, setSecret] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [config, setConfig] = useState<AvatarConfigView | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = async (secretValue: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchAvatarConfig(secretValue);
      setConfig(result);
      setUnlocked(true);
      sessionStorage.setItem("mbj_admin_secret", secretValue);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load avatar configuration.");
      setUnlocked(false);
      sessionStorage.removeItem("mbj_admin_secret");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const saved = sessionStorage.getItem("mbj_admin_secret");
    if (saved) {
      setSecret(saved);
      load(saved);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    load(secret);
  };

  const handleFilePicked = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFile(file);
    setConfirmOpen(true);
  };

  const confirmUpload = async () => {
    if (!pendingFile) return;
    setUploading(true);
    setError(null);
    try {
      const result = await uploadAvatarConfig(pendingFile, secret);
      setConfig(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      setConfirmOpen(false);
      setPendingFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const cancelUpload = () => {
    setConfirmOpen(false);
    setPendingFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  if (!unlocked) {
    return (
      <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
        <Nav />
        <main className="pt-32 pb-20 px-5 flex justify-center">
          <div className="w-full max-w-sm">
            <h1 className="font-display text-2xl mb-2">Admin Access</h1>
            <p className="text-sm text-[#B8B2A2] mb-6">
              Enter the admin key to manage the avatar configuration.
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
      <main className="pt-28 pb-20 px-5 sm:px-10 max-w-2xl mx-auto">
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
          <Link
            href="/admin/calls"
            className="text-sm text-[#B8B2A2] hover:text-[#C9A227] pb-3 transition whitespace-nowrap"
          >
            Call Requests
          </Link>
          <span className="text-sm font-semibold pb-3 border-b-2 border-[#C9A227] text-[#C9A227] whitespace-nowrap">
            Avatar
          </span>
        </div>

        <h1 className="font-display text-3xl mb-2">Avatar Configuration</h1>
        <p className="text-sm text-[#B8B2A2] mb-8 leading-relaxed">
          One reference photo drives the central account's digital avatar across every member
          call. Uploading a new photo replaces it immediately and everywhere — there is no way to
          store more than one.
        </p>

        {error && <p className="text-sm text-[#E0716B] mb-4">{error}</p>}

        <div className="rounded-lg border border-white/10 bg-[#161A20] p-6 mb-6">
          <p className="text-xs uppercase tracking-wider text-[#B8B2A2] mb-4">
            Current Reference Photo
          </p>
          {config ? (
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={config.imageUrl}
                alt="Current avatar reference"
                className="w-32 h-32 rounded-lg object-cover border border-white/10"
              />
              <div className="text-xs text-[#B8B2A2] space-y-1">
                <p>Last updated {new Date(config.updatedAt).toLocaleString()}</p>
                <p>By {config.updatedBy}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#B8B2A2]">
              No reference photo configured yet. Upload one below to activate the digital avatar.
            </p>
          )}
        </div>

        <div className="rounded-lg border border-white/10 bg-[#161A20] p-6">
          <label className="block text-xs uppercase tracking-wider text-[#B8B2A2] mb-3">
            {config ? "Replace Reference Photo" : "Upload Reference Photo"}
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFilePicked}
            disabled={uploading}
            className="text-xs text-[#B8B2A2]"
          />
        </div>

        {confirmOpen && pendingFile && (
          <div
            className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center px-6"
            onClick={cancelUpload}
          >
            <div
              className="max-w-sm w-full rounded-lg border border-[#C9A227]/40 bg-[#161A20] p-8"
              onClick={(e) => e.stopPropagation()}
            >
              <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#C9A227] mb-4">
                Confirm Replacement
              </p>
              <h3 className="font-display font-semibold text-lg mb-3">
                Replace the avatar for all members?
              </h3>
              <p className="text-sm text-[#B8B2A2] mb-6 leading-relaxed">
                This replaces the digital avatar's appearance immediately, across every future
                member call. The previous reference photo will be deleted.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={confirmUpload}
                  disabled={uploading}
                  className="flex-1 rounded-md bg-[#C9A227] text-[#12151A] font-semibold py-3 text-xs uppercase tracking-wider hover:brightness-110 transition disabled:opacity-60"
                >
                  {uploading ? "Uploading…" : "Replace Avatar"}
                </button>
                <button
                  onClick={cancelUpload}
                  disabled={uploading}
                  className="flex-1 rounded-md border border-white/20 py-3 text-xs uppercase tracking-wider hover:border-white/40 transition disabled:opacity-60"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
