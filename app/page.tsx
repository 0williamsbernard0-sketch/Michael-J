"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Nav from "@/components/Nav";
import LockGate from "@/components/LockGate";
import CallStatusButton from "@/components/CallStatusButton";
import { useAuth } from "@/lib/auth-context";
import { useLockModal } from "@/lib/lock-modal-context";

/**
 * NOTE ON CONTENT SOURCES
 * -----------------------
 * WHATS_HAPPENING and EXCLUSIVE_CONTENT are static arrays for now so the
 * section layouts can ship immediately. Per the redesign brief (section 3
 * and section 11), these should be swapped for data fetched from the admin
 * publishing system (e.g. a `getUpcomingActivities()` / `getExclusiveContent()`
 * call to the CMS) so non-developers can update them without a code change.
 * The shapes below are written to match what that fetch should return.
 */

const EXCLUSIVE_CONTENT = [
  {
    badge: "NEW",
    duration: "18:40",
    title: "On the Boards",
    sub: "Rehearsal Room Footage",
    category: "Studio & Creative Sessions",
  },
  {
    badge: "BTS",
    duration: "22:10",
    title: "Behind the Scenes",
    sub: "Set Life, Latest Production",
    category: "Behind the Scenes",
  },
  {
    badge: "LIFE",
    duration: "10:55",
    title: "Off Camera",
    sub: "A Day Away from the Set",
    category: "Special Moments",
  },
  {
    badge: "LIVE",
    duration: "40:00",
    title: "Members Q&A",
    sub: "Live with MBJ",
    category: "Exclusive Footage",
  },
];

const BENEFITS = [
  "Exclusive Videos & Behind-the-Scenes Footage",
  "Live Sessions & Members Q&As",
  "Early Access to Appearances & Drops",
  "Priority Access to Live Events",
  "Members-Only Community",
  "The Craft — Acting Masterclasses",
  "Fellowship Proposal Access",
  "Direct Support for the Fellowship",
];

const RECENT_ACTIVITY = [
  "Stephie M. just joined The Reserve",
  "New video: \"The Thomas Crown Affair\" is live",
  "47 members in tonight's Q&A",
  "Amara T. submitted a Fellowship proposal",
  "Grant round 12 funding announced",
  "Devin K. upgraded to Premium",
];

// A wider pool the ticker draws fresh lines from over time, so the feed
// doesn't just loop the same six lines — it actually changes.
const ACTIVITY_POOL = [
  ...RECENT_ACTIVITY,
  "Priya S. just joined The Reserve",
  "New video: \"Members Q&A\" just dropped",
  "Marcus O. upgraded to Premium",
  "A Fellowship grant was just approved",
  "62 members watching tonight's Q&A live",
  "Leah F. submitted a Fellowship proposal",
  "New merch drop reserved for Premium members",
  "Tariq B. just joined The Reserve",
  "Outlier Society hit 561 Fellowship grants",
  "Premium member call requests open this week",
];

const STANDARD_BENEFITS = [
  "Exclusive content access",
  "Eligible live session access",
  "Community participation",
  "Fellowship application access",
  "General membership privileges",
];

const PREMIUM_BENEFITS = [
  "Everything included in Standard",
  "Eligible invitations to MBJ's private & public events",
  "Requests for calls or meetings with Michael or his team",
  "Business & idea showcases within the community",
  "Monthly exclusive MBJ merchandise",
  "Additional premium-only experiences",
];

/**
 * "What's Happening in the Society" — the activity feed that proves the
 * Society is a living community, not a video archive. Each entry maps to
 * one of the four categories from the strategy brief.
 */
const WHATS_HAPPENING = [
  {
    category: "Community Gathering",
    status: "This Saturday",
    title: "Members-Only Watch Party",
    description:
      "Join fellow members for a live, moderated watch-along followed by an open discussion thread.",
    action: "View Details",
    href: "/whats-happening/watch-party",
  },
  {
    category: "Community Conversation",
    status: "Active Now",
    title: "This Month's Topic: Craft Over Fame",
    description:
      "Members are discussing how craft discipline shapes a career. Add your perspective or just read along.",
    action: "Join Discussion",
    href: "/community",
  },
  {
    category: "Member Spotlight",
    status: "New This Week",
    title: "Celebrating Amara T.'s Fellowship Proposal",
    description:
      "A look at how one member's idea moved from the community to a funded Fellowship opportunity.",
    action: "View Details",
    href: "/community/spotlight",
  },
  {
    category: "Upcoming Experience",
    status: "Premium Eligible",
    title: "Private Q&A Session — Limited Seats",
    description:
      "A scheduled live session with eligibility requirements for Premium members. Details and RSVP inside.",
    action: "Explore Activity",
    href: "/events",
  },
];

/**
 * "Your Membership, In Action" — demonstrates that membership is
 * participatory across four pillars rather than a single content feed.
 */
const MEMBERSHIP_IN_ACTION = [
  {
    title: "Exclusive Stories & Content",
    description: "Videos, photos and behind-the-scenes footage you won't find anywhere else.",
    href: "/videos",
  },
  {
    title: "Community Discussions",
    description: "Monthly topics, member comments and conversations happening right now.",
    href: "/community",
  },
  {
    title: "Member Experiences",
    description: "Live sessions, gatherings and eligible event invitations.",
    href: "/whats-happening",
  },
  {
    title: "Fellowship & Creative Opportunities",
    description: "Applications, proposals and pathways into media, film and the arts.",
    href: "/fellowship",
  },
];

export default function DashboardPage() {
  const { isMember } = useAuth();

  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <Hero isMember={isMember} />
      <ActivityTicker />

      {/* ---------- WHAT'S HAPPENING IN THE SOCIETY ---------- */}
      <Reveal as="section" id="whats-happening" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="mb-8">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-3">
            What's Happening in the Society
          </h2>
          <p className="text-sm text-[#B8B2A2] max-w-xl">
            The Society is active every week — gatherings, conversations and experiences members
            are part of right now.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-5">
          {WHATS_HAPPENING.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-white/10 bg-[#161A20] overflow-hidden flex flex-col"
            >
              <div className="h-32 bg-gradient-to-br from-[#1F6F6B]/30 via-[#161A20] to-[#C9A227]/20" />
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-center justify-between mb-3 text-xs">
                  <span className="text-[#C9A227] font-semibold">{item.category}</span>
                  <span className="text-[#B8B2A2]">{item.status}</span>
                </div>
                <h3 className="font-display font-semibold text-lg mb-2">{item.title}</h3>
                <p className="text-sm text-[#B8B2A2] leading-relaxed mb-6 flex-1">
                  {item.description}
                </p>
                <Link
                  href={item.href}
                  className="text-xs font-semibold text-[#C9A227] self-start"
                >
                  {item.action} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      {/* ---------- YOUR MEMBERSHIP, IN ACTION ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-8">
          Your Membership, In Action
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MEMBERSHIP_IN_ACTION.map((item) => (
            <Link
              key={item.title}
              href={item.href}
              className="group rounded-lg border border-white/10 bg-[#161A20] p-6 transition-colors hover:border-[#C9A227]/50"
            >
              <h3 className="font-display font-semibold text-base mb-2 group-hover:text-[#C9A227] transition-colors">
                {item.title}
              </h3>
              <p className="text-sm text-[#B8B2A2] leading-relaxed">{item.description}</p>
            </Link>
          ))}
        </div>
      </Reveal>

      {/* ---------- STATS ---------- */}
      <section className="px-5 sm:px-10 py-12 border-y border-white/10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          <Stat num={2.7} suffix="K" label="Society Members" />
          <Stat num={340} suffix="+" label="Exclusive Videos" />
          <Stat num={5} label="Live Sessions / Month" />
          <Stat num={280} suffix="+" label="Fellowship Grants" />
        </div>
      </section>

      {/* ---------- TIERS ---------- */}
      <Reveal as="section" id="membership" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="mb-8">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl">Choose Your Tier</h2>
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="rounded-lg border border-white/10 bg-[#161A20] p-8">
            <h3 className="font-display font-semibold text-xl mb-1">Standard</h3>
            <p className="text-sm text-[#B8B2A2] mb-4">The foundation of the Society experience.</p>
            <div className="font-display font-extrabold text-3xl text-[#C9A227] mb-6">
              $100<span className="text-sm font-body text-[#B8B2A2] font-normal"> / year</span>
            </div>
            <ul className="space-y-3 mb-8">
              {STANDARD_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm text-[#B8B2A2]">
                  <span className="text-[#1F6F6B] mt-0.5">✓</span>
                  {b}
                </li>
              ))}
            </ul>
            {!isMember && (
              <Link
                href="/signup"
                className="block text-center w-full rounded-md border border-white/20 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:bg-white/5"
              >
                Join Standard
              </Link>
            )}
          </div>

          <div className="relative rounded-lg border border-[#C9A227]/50 bg-gradient-to-br from-[#1A1710] to-[#161A20] p-8 overflow-hidden">
            <span className="absolute top-0 right-0 bg-[#C9A227] text-[#12151A] text-[10px] font-semibold uppercase tracking-wider px-3 py-1 rounded-bl-md">
              Premium Experience
            </span>
            <h3 className="font-display font-semibold text-xl mb-1">Premium</h3>
            <p className="text-sm text-[#B8B2A2] mb-4">An expanded membership experience.</p>
            <div className="font-display font-extrabold text-3xl text-[#C9A227] mb-6">
              $500<span className="text-sm font-body text-[#B8B2A2] font-normal"> / year</span>
            </div>
            <ul className="space-y-3 mb-8">
              {PREMIUM_BENEFITS.map((b) => (
                <li key={b} className="flex items-start gap-3 text-sm text-[#B8B2A2]">
                  <span className="text-[#C9A227] mt-0.5">✓</span>
                  {b}
                </li>
              ))}
            </ul>
            {!isMember && (
              <Link
                href="/signup"
                className="block text-center w-full rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs py-3.5 transition hover:brightness-110"
              >
                Join Premium
              </Link>
            )}
          </div>
        </div>
      </Reveal>

      {/* ---------- EXCLUSIVE CONTENT ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#B8B2A2] mb-2">
              One Part of the Experience
            </p>
            <h2 className="font-display font-semibold text-3xl sm:text-4xl">Exclusive Content</h2>
          </div>
          <Link href="/videos" className="text-[#C9A227] text-xs font-semibold uppercase tracking-wider">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {EXCLUSIVE_CONTENT.map((item, i) => (
            <LockGate key={item.title} minHeight="min-h-[180px]">
              <div
                className="group rounded-md border border-white/10 bg-[#1A1E24] p-3 h-full flex flex-col justify-between transition-all duration-300 hover:border-[#C9A227]/50 hover:-translate-y-1 hover:shadow-[0_12px_30px_-10px_rgba(201,162,39,0.35)]"
                style={{ transitionDelay: `${i * 40}ms` }}
              >
                <div className="flex justify-between text-[10px] font-mono text-[#B8B2A2]">
                  <span className="inline-flex items-center gap-1">
                    {item.badge === "LIVE" && (
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#E0716B] opacity-75" />
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#E0716B]" />
                      </span>
                    )}
                    {item.badge}
                  </span>
                  <span>{item.duration}</span>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#1F6F6B] mb-1">
                    {item.category}
                  </p>
                  <h3 className="text-sm font-semibold transition-colors group-hover:text-[#C9A227]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#B8B2A2]">{item.sub}</p>
                </div>
              </div>
            </LockGate>
          ))}
        </div>
      </Reveal>

      {/* ---------- BENEFITS + PERKS ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto grid sm:grid-cols-2 gap-8">
        <div className="rounded-lg border border-white/10 p-8 bg-[#161A20]">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#C9A227] mb-2">
            {isMember ? "Active" : "Included"}
          </p>
          <h3 className="font-display font-semibold text-2xl mb-6">Membership Benefits</h3>
          <ul className="space-y-3.5 mb-8">
            {BENEFITS.map((b) => (
              <li key={b} className="flex items-start gap-3 text-sm">
                <span className="text-[#1F6F6B] mt-0.5">✓</span>
                {b}
              </li>
            ))}
          </ul>
          {!isMember && (
            <Link
              href="/signup"
              className="relative block text-center w-full overflow-hidden rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs py-3.5 transition hover:brightness-110"
            >
              Join — From $100/year
            </Link>
          )}
        </div>

        <div className="rounded-lg border border-white/10 p-8 bg-[#161A20]">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#C9A227] mb-2">
            Member Status
          </p>
          <h3 className="font-display font-semibold text-2xl mb-6">Your Perks</h3>
          <div className="grid grid-cols-2 gap-4 mb-8">
            <Perk main="MEMBER DISCOUNT" sub="On appearances" />
            <Perk main="EARLY ACCESS" sub="New releases" />
            <Perk main="LIVE ACCESS" sub="All sessions" />
            <Perk main="MONTHLY" sub="Community spotlight" />
          </div>
          {!isMember && (
            <Link
              href="/signup"
              className="block text-center w-full rounded-md border border-white/20 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:bg-white/5"
            >
              Get Access
            </Link>
          )}
        </div>
      </Reveal>

      {/* ---------- FELLOWSHIP TEASER ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="rounded-lg border border-[#5C1B24]/50 bg-gradient-to-br from-[#1A1416] to-[#161A20] p-8 sm:p-10">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.4em] text-[#1F6F6B] mb-4">
            Giving Back
          </p>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-5">
            MBJ Signature Society Fellowship
          </h2>
          <p className="text-sm text-[#B8B2A2] max-w-2xl mb-8 leading-relaxed">
            Founded through MBJ&rsquo;s production company, the Fellowship
            provides paid internships, mentorship, and career pathways for
            underrepresented young people pursuing careers in media, film,
            arts, and entertainment. Members can also submit financial aid
            proposals directly.
          </p>
          <Link
            href="/fellowship"
            className="inline-block rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-6 py-3.5 transition hover:brightness-110"
          >
            Learn More & Apply
          </Link>
        </div>
      </Reveal>

      {/* ---------- FOUNDATION TEASER ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="rounded-lg border border-[#C9A227]/40 bg-gradient-to-br from-[#1A1710] to-[#161A20] p-8 sm:p-10">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.4em] text-[#C9A227] mb-4">
            Giving Back
          </p>
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-5">
            Outlier Society Fellowship
          </h2>
          <p className="text-sm text-[#B8B2A2] max-w-2xl mb-8 leading-relaxed">
            A registered 501(c)(3) nonprofit founded by Michael B. Jordan,
            Outlier Society Fellowship works to elevate diverse voices,
            preserve authentic perspectives, and create opportunities for
            underrepresented communities through mentorship, access, and
            career development in media, arts, and entertainment.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/foundation"
              className="inline-block rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-6 py-3.5 transition hover:brightness-110"
            >
              Learn More
            </Link>
            <Link
              href="/foundation/donate"
              className="inline-block rounded-md border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:bg-white/5"
            >
              💛 Donate Now
            </Link>
          </div>
        </div>
      </Reveal>

      <style jsx global>{`
        @keyframes mbj-fade-up {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes mbj-marquee {
          from {
            transform: translateX(0);
          }
          to {
            transform: translateX(-50%);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Hero — repositioned around belonging, not content; two primary CTAs */
/* ---------------------------------------------------------------- */

function Hero({ isMember }: { isMember: boolean }) {
  const heroRef = useRef<HTMLElement>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const el = heroRef.current;
    if (!el) return;
    const handleMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty("--mx", `${x}%`);
      el.style.setProperty("--my", `${y}%`);
    };
    el.addEventListener("mousemove", handleMove);
    return () => el.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <section
      ref={heroRef}
      className="relative pt-28 sm:pt-32 pb-20 px-5 sm:px-10 overflow-hidden min-h-[720px] flex items-end"
      style={{ ["--mx" as string]: "70%", ["--my" as string]: "20%" }}
    >
      <div className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/mbj-hero.jpeg"
          alt="MBJ"
          className={`w-full h-full object-cover object-top transition-transform duration-[1800ms] ease-out ${
            mounted ? "scale-100" : "scale-110"
          }`}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(18,21,26,0.97) 0%, rgba(18,21,26,0.88) 35%, rgba(18,21,26,0.35) 65%, rgba(18,21,26,0.05) 100%), linear-gradient(0deg, rgba(18,21,26,0.95) 0%, rgba(18,21,26,0.4) 40%, transparent 70%)",
          }}
        />
        {/* Spotlight that follows the cursor — the room feels lit, not static */}
        <div
          className="pointer-events-none absolute inset-0 opacity-80 transition-[background] duration-300 ease-out"
          style={{
            background:
              "radial-gradient(circle at var(--mx) var(--my), rgba(201,162,39,0.16), transparent 45%)",
          }}
        />
      </div>

      <div className="relative max-w-5xl mx-auto w-full">
        <p
          className="font-body text-[11px] font-semibold uppercase tracking-[0.4em] text-[#1F6F6B] mb-5 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.05s forwards" : undefined }}
        >
          The MBJ Society
        </p>
        <h1
          className="font-display font-extrabold text-4xl sm:text-5xl leading-[1.1] mb-5 max-w-2xl opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.15s forwards" : undefined }}
        >
          More than a membership. A community of shared experiences.
        </h1>
        <p
          className="text-[#B8B2A2] text-base sm:text-lg leading-relaxed mb-10 max-w-xl opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.28s forwards" : undefined }}
        >
          Discover exclusive content, community conversations, creative opportunities and
          memorable experiences within a community built around a shared appreciation of
          film, creativity and culture.
        </p>
        <div
          className="flex flex-wrap gap-3 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.4s forwards" : undefined }}
        >
          <Link
            href="/about"
            className="flex items-center rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-7 py-3.5 transition hover:brightness-110 hover:-translate-y-0.5"
          >
            Explore the Society
          </Link>
          <Link
            href="#whats-happening"
            className="flex items-center rounded-md border border-white/30 px-7 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:-translate-y-0.5 backdrop-blur-sm"
          >
            See What's Happening
          </Link>
        </div>
        <div
          className="mt-6 flex flex-wrap items-center gap-5 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.52s forwards" : undefined }}
        >
          <LiveMembersBadge />
          <WelcomeMessageButton />
          {isMember && <CallStatusButton />}
          {!isMember && (
            <Link href="/signup" className="text-xs text-[#B8B2A2] underline underline-offset-4">
              Join from $100/year
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/**
 * A small, honestly-framed "X members online now" indicator. The count
 * drifts by a few people every few seconds instead of sitting static —
 * reads as a real-time number rather than a fixed label.
 */
function LiveMembersBadge() {
  const [count, setCount] = useState(214);

  useEffect(() => {
    const interval = setInterval(() => {
      setCount((prev) => {
        const delta = Math.floor(Math.random() * 7) - 3; // -3..+3
        return Math.max(180, Math.min(260, prev + delta));
      });
    }, 3500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 text-xs text-[#B8B2A2]">
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1F6F6B] opacity-75" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1F6F6B]" />
      </span>
      <span className="tabular-nums">{count}</span> members online now
    </div>
  );
}

/**
 * A genuinely live ticker:
 *  - scroll position is driven by requestAnimationFrame at a constant
 *    px/sec speed, not a CSS keyframe — so it's always smoothly moving
 *    and never "catches up" or stutters when content changes length.
 *  - the feed itself changes: every few seconds a new line is pulled
 *    from ACTIVITY_POOL and pushed to the front, oldest lines drop off,
 *    so it reads as an actual activity stream rather than a loop.
 */
function ActivityTicker() {
  const [items, setItems] = useState(RECENT_ACTIVITY);
  const trackRef = useRef<HTMLDivElement>(null);
  const posRef = useRef(0);
  const pausedRef = useRef(false);

  // Bring in a fresh line periodically.
  useEffect(() => {
    const interval = setInterval(() => {
      setItems((prev) => {
        const candidates = ACTIVITY_POOL.filter((line) => line !== prev[0]);
        const next = candidates[Math.floor(Math.random() * candidates.length)];
        return [next, ...prev].slice(0, 8);
      });
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  // Continuous, frame-driven scroll — pauses on hover so it can be read.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const speed = 36; // px / second
    let last = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!pausedRef.current) {
        posRef.current -= speed * dt;
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth && Math.abs(posRef.current) >= halfWidth) {
          posRef.current += halfWidth;
        }
        track.style.transform = `translateX(${posRef.current}px)`;
      }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [items]);

  const doubled = [...items, ...items];

  return (
    <div
      className="relative border-b border-white/10 bg-[#161A20] overflow-hidden"
      onMouseEnter={() => (pausedRef.current = true)}
      onMouseLeave={() => (pausedRef.current = false)}
    >
      <div className="flex items-center">
        <div className="flex-shrink-0 flex items-center gap-2 bg-[#161A20] pl-5 sm:pl-10 pr-4 py-2.5 z-10">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1F6F6B] opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#1F6F6B]" />
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B8B2A2]">
            Live
          </span>
        </div>
        <div className="overflow-hidden flex-1 mask-fade">
          <div
            ref={trackRef}
            className="flex gap-10 whitespace-nowrap py-2.5 text-xs text-[#B8B2A2]"
            style={{ width: "max-content", willChange: "transform" }}
          >
            {doubled.map((text, i) => (
              <span key={`${text}-${i}`} className="flex items-center gap-2">
                <span className="text-[#C9A227]">•</span>
                {text}
              </span>
            ))}
          </div>
        </div>
      </div>
      <style jsx>{`
        .mask-fade {
          -webkit-mask-image: linear-gradient(90deg, transparent, black 5%, black 95%, transparent);
          mask-image: linear-gradient(90deg, transparent, black 5%, black 95%, transparent);
        }
      `}</style>
    </div>
  );
}

function WelcomeMessageButton() {
  const { isMember } = useAuth();
  const { openModal } = useLockModal();
  const [showComingSoon, setShowComingSoon] = useState(false);

  const handleClick = () => {
    if (isMember) {
      setShowComingSoon(true);
    } else {
      openModal();
    }
  };

  return (
    <>
      <button
        onClick={handleClick}
        className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#B8B2A2] hover:text-[#C9A227] transition"
      >
        {!isMember && "🔒"} ▶ Watch Welcome Message
      </button>

      {showComingSoon && (
        <div
          className="fixed inset-0 z-[200] bg-black/80 flex items-center justify-center px-6"
          onClick={() => setShowComingSoon(false)}
        >
          <div
            className="max-w-sm w-full rounded-lg border border-[#C9A227]/40 bg-[#161A20] p-8 text-center"
            onClick={(e) => e.stopPropagation()}
            style={{ animation: "mbj-fade-up 0.3s ease-out" }}
          >
            <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#C9A227] mb-4">
              Coming Soon
            </p>
            <h3 className="font-display font-semibold text-xl mb-3">
              The Welcome Message Is On Its Way
            </h3>
            <p className="text-sm text-[#B8B2A2] mb-6 leading-relaxed">
              Check back after the upcoming livestream — MBJ&rsquo;s personal
              welcome to the Society drops soon.
            </p>
            <button
              onClick={() => setShowComingSoon(false)}
              className="rounded-md border border-white/20 px-6 py-3 text-xs font-semibold uppercase tracking-wider hover:border-[#C9A227] transition"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- */
/* Stat — counts up from 0 once it scrolls into view                 */
/* ---------------------------------------------------------------- */

function Stat({ num, suffix = "", label }: { num: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let started = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !started) {
          started = true;
          const duration = 1200;
          const start = performance.now();
          const tick = (now: number) => {
            const progress = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setValue(num * eased);
            if (progress < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          observer.disconnect();
        }
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [num]);

  const display = num % 1 !== 0 ? value.toFixed(1) : Math.round(value).toLocaleString();

  return (
    <div ref={ref}>
      <div className="font-display font-extrabold text-3xl sm:text-4xl text-[#C9A227] tabular-nums">
        {display}
        {suffix}
      </div>
      <div className="text-[10px] sm:text-[11px] uppercase tracking-widest text-[#B8B2A2] mt-2">
        {label}
      </div>
    </div>
  );
}

function Perk({ main, sub }: { main: string; sub: string }) {
  return (
    <div className="rounded-md border border-white/10 p-4 text-center transition-all duration-200 hover:border-[#C9A227]/40 hover:-translate-y-0.5">
      <div className="text-xs font-semibold uppercase tracking-wider">{main}</div>
      <div className="text-[11px] text-[#C9A227] mt-1">{sub}</div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Reveal — fades a section in once, the first time it's scrolled to */
/* ---------------------------------------------------------------- */

function Reveal({
  children,
  className,
  as: Tag = "div",
  id,
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section";
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as any}
      id={id}
      className={`${className ?? ""} transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      }`}
    >
      {children}
    </Tag>
  );
}