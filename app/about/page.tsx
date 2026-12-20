"use client";

import Link from "next/link";
import Nav from "@/components/Nav";
import Reveal from "@/components/Reveal";

const VISION = [
  {
    number: "01",
    title: "Connection",
    description:
      "Creating an environment where individuals can connect through shared interests, conversations and experiences.",
  },
  {
    number: "02",
    title: "Creativity",
    description: "Celebrating storytelling, film, artistic expression and the creative process.",
  },
  {
    number: "03",
    title: "Opportunity",
    description:
      "Encouraging the discovery of creative opportunities, mentorship resources and professional development initiatives.",
  },
  {
    number: "04",
    title: "Community",
    description: "Building an environment where participation, mutual respect and shared experiences matter.",
  },
];

const EXPERIENCES = [
  {
    title: "Exclusive Content",
    description: "Discover exclusive videos, behind-the-scenes material, photographs and special uploads of Michael B Jordan.",
    action: "Explore Content",
    href: "/videos",
  },
  {
    title: "The Community",
    description: "Participate in discussions, share interests and connect with other members.",
    action: "Visit Community",
    href: "/community",
  },
  {
    title: "Live Sessions",
    description: "Explore available live sessions, conversations and scheduled programming.",
    action: "Explore Live",
    href: "/livestreams",
  },
  {
    title: "The Craft",
    description: "Discover acting-related educational content, creative discussions and masterclass opportunities.",
    action: "Explore the Craft",
    href: "/craft",
  },
  {
    title: "Events & Experiences",
    description: "Explore announced activities, eligible invitations and upcoming community experiences.",
    action: "View Events",
    href: "/events",
  },
  {
    title: "Fellowship",
    description: "Discover fellowship information, application opportunities and creative development initiatives.",
    action: "Learn More",
    href: "/fellowship",
  },
];

export default function AboutSocietyPage() {
  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />

      {/* ---------- HERO ---------- */}
      <section className="relative pt-32 sm:pt-40 pb-24 px-5 sm:px-10 overflow-hidden min-h-[560px] flex items-end">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/mbj-about-hero.jpg"
            alt="The MBJ Society"
            className="w-full h-full object-cover object-top"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(0deg, rgba(18,21,26,0.97) 0%, rgba(18,21,26,0.75) 45%, rgba(18,21,26,0.3) 100%)",
            }}
          />
        </div>
        <div className="relative max-w-3xl mx-auto w-full text-center">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.4em] text-[#1F6F6B] mb-5">
            Discover the Society
          </p>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl leading-[1.1] mb-6">
            More than a membership. A shared experience.
          </h1>
          <p className="text-[#B8B2A2] text-base leading-relaxed max-w-2xl mx-auto">
            The MBJ Society brings together a community of individuals connected by a shared
            appreciation for film, creativity, storytelling, culture and meaningful experiences.
            It is a space designed to encourage participation, celebrate creativity, discover
            opportunities and create connections through shared interests.
          </p>
        </div>
      </section>

      {/* ---------- OUR STORY ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-3xl mx-auto text-center">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-6">
          The Story Behind the Society
        </h2>
        <p className="text-sm sm:text-base text-[#B8B2A2] leading-relaxed mb-4">
          The Society represents an idea that extends beyond entertainment and exclusive content.
          It is built around the belief that shared interests can bring people together, inspire
          creativity and create opportunities for meaningful participation.
        </p>
        <p className="text-sm sm:text-base text-[#B8B2A2] leading-relaxed">
          Through its community, exclusive programming, creative initiatives and fellowship
          opportunities, the Society aims to provide an environment where members can discover,
          engage and participate in something beyond their everyday digital experiences.
        </p>
      </Reveal>

      {/* ---------- OUR VISION ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-10 text-center">
          What We Believe In
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VISION.map((item) => (
            <div
              key={item.number}
              className="rounded-lg border border-white/10 bg-[#161A20] p-6 transition-colors hover:border-[#C9A227]/40"
            >
              <span className="block font-display font-semibold text-sm text-[#C9A227] mb-4">
                {item.number}
              </span>
              <h3 className="font-display font-semibold text-lg mb-3">{item.title}</h3>
              <p className="text-sm text-[#B8B2A2] leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </Reveal>

      {/* ---------- THE SOCIETY EXPERIENCE ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="mb-10 text-center">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-4">
            Discover What Makes the Society
          </h2>
          <p className="text-sm sm:text-base text-[#B8B2A2] max-w-2xl mx-auto">
            Membership extends beyond viewing exclusive content. Explore the different
            experiences and opportunities available within the Society.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {EXPERIENCES.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border border-white/10 bg-[#161A20] p-6 flex flex-col transition-colors hover:border-[#C9A227]/40"
            >
              <h3 className="font-display font-semibold text-lg mb-2">{item.title}</h3>
              <p className="text-sm text-[#B8B2A2] leading-relaxed mb-6 flex-1">
                {item.description}
              </p>
              <Link href={item.href} className="text-xs font-semibold text-[#C9A227] self-start">
                {item.action} →
              </Link>
            </div>
          ))}
        </div>
      </Reveal>

      {/* ---------- BEYOND THE COMMUNITY ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-5xl mx-auto">
        <div className="mb-10 text-center">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-4">
            Creativity. Opportunity. Giving Back.
          </h2>
          <p className="text-sm sm:text-base text-[#B8B2A2] max-w-2xl mx-auto">
            The Society also highlights initiatives that extend beyond its everyday membership
            experience. Through its fellowship and community-development initiatives, members can
            discover opportunities connected to creative development, mentorship, education and
            emerging talent. Our objective is to encourage an environment where creativity is
            celebrated and opportunities for development can be discovered.
          </p>
        </div>
        <div className="grid sm:grid-cols-2 gap-6">
          <div className="rounded-lg border border-[#5C1B24]/50 bg-gradient-to-br from-[#1A1416] to-[#161A20] p-8">
            <h3 className="font-display font-semibold text-xl mb-3">
              MBJ Signature Society Fellowship
            </h3>
            <p className="text-sm text-[#B8B2A2] leading-relaxed mb-6">
              Paid internships, mentorship and career pathways for underrepresented young people
              pursuing careers in media, film, arts and entertainment.
            </p>
            <Link
              href="/fellowship"
              className="inline-block text-xs font-semibold uppercase tracking-wider text-[#C9A227]"
            >
              Learn More & Apply →
            </Link>
          </div>
          <div className="rounded-lg border border-[#C9A227]/40 bg-gradient-to-br from-[#1A1710] to-[#161A20] p-8">
            <h3 className="font-display font-semibold text-xl mb-3">Outlier Society Fellowship</h3>
            <p className="text-sm text-[#B8B2A2] leading-relaxed mb-6">
              A registered 501(c)(3) nonprofit elevating diverse voices and creating career
              development opportunities in media, arts and entertainment.
            </p>
            <Link
              href="/foundation"
              className="inline-block text-xs font-semibold uppercase tracking-wider text-[#C9A227]"
            >
              Learn More →
            </Link>
          </div>
        </div>
      </Reveal>

      {/* ---------- MEMBERSHIP ---------- */}
      <Reveal as="section" className="px-5 sm:px-10 py-16 max-w-3xl mx-auto text-center">
        <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-5">
          Find Your Place in the Society.
        </h2>
        <p className="text-sm sm:text-base text-[#B8B2A2] leading-relaxed mb-9 max-w-xl mx-auto">
          Every member has an opportunity to explore the Society through its available membership
          experiences. Whether you are interested in exclusive content, community participation,
          creative opportunities or additional membership privileges, discover the tier that
          aligns with your interests.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link
            href="/#membership"
            className="rounded-md border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider transition hover:border-[#C9A227] hover:bg-white/5"
          >
            Explore Standard Membership
          </Link>
          <Link
            href="/#membership"
            className="rounded-md border border-[#C9A227]/50 px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-[#C9A227] transition hover:bg-[#C9A227]/10"
          >
            Discover Premium Membership
          </Link>
        </div>
      </Reveal>

      {/* ---------- CLOSING ---------- */}
      <section className="relative px-5 sm:px-10 py-24 overflow-hidden">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/mbj-about-hero.jpg"
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-[#12151A]/85" />
        </div>
        <div className="relative max-w-2xl mx-auto text-center">
          <h2 className="font-display font-semibold text-3xl sm:text-4xl mb-5">
            A community built around more than what we watch.
          </h2>
          <p className="text-sm sm:text-base text-[#B8B2A2] leading-relaxed mb-9">
            Discover a space where shared interests, creativity, community and experiences come
            together.
          </p>
          <Link
            href="/"
            className="inline-block rounded-md bg-[#C9A227] text-[#12151A] font-semibold uppercase tracking-wider text-xs px-7 py-3.5 transition hover:brightness-110"
          >
            Explore the Society
          </Link>
        </div>
      </section>
    </div>
  );
}
