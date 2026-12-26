"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

/**
 * Wraps a member-only page's content. Visitors who are not logged in are
 * redirected straight to /login instead of hitting a 404 or a blank page —
 * so a link to a members-only route always resolves to something, rather
 * than looking broken before the person has signed up.
 *
 * Waits for auth-context's `loading` flag before deciding: without this,
 * a genuine logged-in member could get redirected for one frame on a hard
 * refresh, before getSession() has resolved and isMember briefly reads false.
 */
export default function RequireMember({ children }: { children: React.ReactNode }) {
  const { isMember, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !isMember) {
      router.replace("/login");
    }
  }, [loading, isMember, router]);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-5">
        <p className="text-xs uppercase tracking-wider text-[#B8B2A2]">Loading…</p>
      </div>
    );
  }

  if (!isMember) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-5">
        <p className="text-xs uppercase tracking-wider text-[#B8B2A2]">Redirecting to login…</p>
      </div>
    );
  }

  return <>{children}</>;
}
