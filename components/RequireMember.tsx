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
 * NOTE: this reads only `isMember` from useAuth, matching how it's used
 * elsewhere in this codebase (Nav.tsx, page.tsx). If auth-context exposes
 * an async "loading" flag while it checks the session on first load, wire
 * it in here (e.g. `const { isMember, isLoading } = useAuth()` and skip the
 * redirect while isLoading is true) — otherwise a genuine logged-in member
 * could see a one-frame redirect flash on a hard refresh before their
 * session resolves.
 */
export default function RequireMember({ children }: { children: React.ReactNode }) {
  const { isMember } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isMember) {
      router.replace("/login");
    }
  }, [isMember, router]);

  if (!isMember) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center px-5">
        <p className="text-xs uppercase tracking-wider text-[#B8B2A2]">Redirecting to login…</p>
      </div>
    );
  }

  return <>{children}</>;
}
