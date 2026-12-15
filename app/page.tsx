"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Nav from "@/components/Nav";
import LockGate from "@/components/LockGate";
import { useAuth } from "@/lib/auth-context";
import { useLockModal } from "@/lib/lock-modal-context";

const EXCLUSIVE_CONTENT = [
  { badge: "NEW", duration: "18:40", title: "On the Boards", sub: "Rehearsal Room Footage" },
  { badge: "BTS", duration: "22:10", title: "Behind the Scenes", sub: "Set Life, Latest Production" },
  { badge: "LIFE", duration: "10:55", title: "Off Camera", sub: "A Day Away from the Set" },
  { badge: "LIVE", duration: "40:00", title: "Members Q&A", sub: "Live with MBJ" },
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
  "Jordan M. just joined The Reserve",
  "New video: \"On the Boards\" is live",
  "47 members in tonight's Q&A",
  "Amara T. submitted a Fellowship proposal",
  "Grant round 12 funding announced",
  "Devin K. upgraded to Premium",
];

export default function DashboardPage() {
  const { isMember } = useAuth();

  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <Hero isMember={isMember} />
      <ActivityTicker />

      {/* ---------- STATS ---------- */}
      <section className="px-5 sm:px-10 py-12 border-y border-white/10">
        <div className="max-w-5xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-8 text-center">
          <Stat num={1.8} suffix="M" label="Society Members" />
          <Stat num={340} suffix="+" label="Exclusive Videos" />
          <Stat num={12} label="Live Sessions / Month" />
          <Stat num={560} suffix="+" label="Fellowship Grants" />
        </div>
      </section>

      {/* ---------- EXCLUSIVE CONTENT ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="flex items-end justify-between mb-8">
          <div>
            <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#B8B2A2] mb-2">
              Members Only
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
              Join — $100/year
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
/* Hero — cursor-reactive glow, staggered entrance, live member count */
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
      className="relative pt-28 sm:pt-32 pb-20 px-5 sm:px-10 overflow-hidden min-h-[680px] flex items-end"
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
          Welcome to
        </p>
        <h1
          className="font-display font-extrabold text-6xl sm:text-7xl leading-[0.98] mb-5 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.15s forwards" : undefined }}
        >
          The MBJ
          <br />
          Society
        </h1>
        <p
          className="text-[#C9A227] italic font-display font-medium text-xl tracking-wide mb-4 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.28s forwards" : undefined }}
        >
          Michael B. Jordan
        </p>
        <p
          className="text-[#B8B2A2] font-body text-xs uppercase tracking-[0.15em] mb-10 max-w-md opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.4s forwards" : undefined }}
        >
          Actor · Producer · Mentor
          <br />
          <span className="normal-case tracking-normal text-sm block mt-2">
            Thank you for being part of the story.
          </span>
        </p>
        <div
          className="flex flex-wrap gap-3 opacity-0"
          style={{ animation: mounted ? "mbj-fade-up 0.7s ease-out 0.52s forwards" : undefined }}
        >
          <WelcomeMessageButton />
          {!isMember && (
            <Link
              href="/signup"
              className="flex items-center rounded-md border border-white/30 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:-translate-y-0.5 self-start backdrop-blur-sm"
            >
              Join the Society — From $100/year
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

function ActivityTicker() {
  const items = [...RECENT_ACTIVITY, ...RECENT_ACTIVITY];
  return (
    <div className="relative border-b border-white/10 bg-[#161A20] overflow-hidden">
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
            className="flex gap-10 whitespace-nowrap py-2.5 text-xs text-[#B8B2A2]"
            style={{ animation: "mbj-marquee 32s linear infinite", width: "max-content" }}
          >
            {items.map((text, i) => (
              <span key={i} className="flex items-center gap-2">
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
        className="flex items-center justify-center gap-2 rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-7 py-3.5 transition hover:brightness-110 hover:-translate-y-0.5"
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
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section";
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
      className={`${className ?? ""} transition-all duration-700 ease-out ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      }`}
    >
      {children}
    </Tag>
  );
}
