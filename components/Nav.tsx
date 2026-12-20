"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import MessagesBell from "@/components/MessagesBell";

type NavItem = {
  label: string;
  href?: string;
  children?: { href: string; label: string }[];
};

// Reorganised per the redesign brief: grouped by what members are doing
// (Society / Access / Experiences) rather than a flat list of every page.
// Coupons now lives inside Membership & Account rather than as a top-level
// item, since it's an account-level utility, not a community destination.
const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Dashboard" },
  {
    label: "The Society",
    children: [
      { href: "/about", label: "About the Society" },
      { href: "/community", label: "Community" },
      { href: "/community/spotlight", label: "Member Spotlight" },
    ],
  },
  {
    label: "Exclusive Access",
    children: [
      { href: "/videos", label: "Videos" },
      { href: "/photos", label: "Photos" },
      { href: "/livestreams", label: "Live Sessions" },
      { href: "/fan-gallery", label: "Fan Gallery" },
    ],
  },
  {
    label: "Experiences",
    children: [
      { href: "/whats-happening", label: "What's Happening" },
      { href: "/events", label: "Events" },
      { href: "/community/activities", label: "Member Activities" },
    ],
  },
  {
    label: "The Craft",
    children: [
      { href: "/craft", label: "Acting Masterclasses" },
      { href: "/craft/resources", label: "Creative Resources" },
    ],
  },
  {
    label: "Fellowship",
    children: [
      { href: "/fellowship", label: "Applications" },
      { href: "/fellowship/opportunities", label: "Opportunities" },
    ],
  },
  { href: "/foundation", label: "Foundation" },
  { href: "/merch", label: "Merch" },
  { href: "/messages", label: "Messages" },
  { href: "/support", label: "Support" },
  { href: "/account", label: "Membership & Account" },
];

export default function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const pathname = usePathname();
  const { isMember, memberName, logout } = useAuth();

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  // Auto-expand whichever group contains the current route, so a member
  // on /community sees the Society group already open instead of having
  // to rediscover where they are.
  useEffect(() => {
    const match = NAV_ITEMS.find((item) =>
      item.children?.some((child) => pathname === child.href)
    );
    setOpenGroup(match?.label ?? null);
  }, [pathname]);

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-40 flex items-center justify-between px-5 sm:px-10 py-4 bg-[#12151A]/95 backdrop-blur border-b border-white/10">
        <Link href="/" className="font-display font-semibold tracking-[0.2em] text-lg sm:text-xl">
          MBJ <span className="text-[#C9A227]">SOCIETY</span>
        </Link>
        <div className="flex items-center gap-3">
          {isMember && <MessagesBell />}
          {isMember ? (
            <Link
              href="/account"
              className="rounded-full border border-[#1F6F6B] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              {memberName ?? "My Account"}
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-full border border-[#C9A227] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider"
            >
              Login
            </Link>
          )}
          <button
            aria-label="Menu"
            onClick={() => setMenuOpen((v) => !v)}
            className="flex flex-col gap-1.5 p-2"
          >
            <span className="block h-[1.5px] w-6 bg-[#F1ECDF]" />
            <span className="block h-[1.5px] w-6 bg-[#F1ECDF]" />
            <span className="block h-[1.5px] w-6 bg-[#F1ECDF]" />
          </button>
        </div>
      </header>

      {menuOpen && (
        <nav className="fixed inset-0 z-[100] h-[100dvh] w-screen overflow-y-auto bg-[#0C0E12] flex flex-col px-8 pt-24">
          <button
            className="absolute top-5 right-5 text-2xl"
            onClick={() => setMenuOpen(false)}
            aria-label="Close menu"
          >
            ✕
          </button>

          <p className="font-body text-[11px] uppercase tracking-[0.35em] text-[#B8B2A2] mb-6">
            Menu
          </p>

          <ul className="flex flex-col">
            {NAV_ITEMS.map((item) => {
              const isActive = item.href
                ? pathname === item.href
                : item.children?.some((child) => pathname === child.href);
              const isOpen = openGroup === item.label;

              if (!item.children) {
                return (
                  <li key={item.href} className="border-b border-white/10">
                    <Link
                      href={item.href!}
                      onClick={() => setMenuOpen(false)}
                      className={
                        "flex items-baseline gap-4 py-4 font-display font-semibold text-2xl transition-colors " +
                        (isActive ? "text-[#C9A227]" : "text-[#F1ECDF] hover:text-[#C9A227]")
                      }
                    >
                      {item.label}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={item.label} className="border-b border-white/10">
                  <button
                    onClick={() => setOpenGroup(isOpen ? null : item.label)}
                    aria-expanded={isOpen}
                    className={
                      "flex w-full items-center justify-between py-4 font-display font-semibold text-2xl transition-colors " +
                      (isActive ? "text-[#C9A227]" : "text-[#F1ECDF] hover:text-[#C9A227]")
                    }
                  >
                    {item.label}
                    <span
                      className={`text-base transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    >
                      ▾
                    </span>
                  </button>
                  {isOpen && (
                    <ul className="pb-4 pl-1 flex flex-col">
                      {item.children.map((child) => (
                        <li key={child.href}>
                          <Link
                            href={child.href}
                            onClick={() => setMenuOpen(false)}
                            className={
                              "block py-2.5 text-sm font-semibold uppercase tracking-wider transition-colors " +
                              (pathname === child.href
                                ? "text-[#C9A227]"
                                : "text-[#B8B2A2] hover:text-[#C9A227]")
                            }
                          >
                            {child.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>

          <div className="mt-10 pt-6 border-t border-white/10 pb-10">
            {isMember ? (
              <button
                onClick={async () => {
                  await logout();
                  setMenuOpen(false);
                }}
                className="text-xs uppercase tracking-wider text-[#B8B2A2] font-semibold"
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/signup"
                onClick={() => setMenuOpen(false)}
                className="inline-block rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-6 py-3.5"
              >
                Join — $100/year
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
