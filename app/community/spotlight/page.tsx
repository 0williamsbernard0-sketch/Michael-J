"use client";

import Nav from "@/components/Nav";
import RequireMember from "@/components/RequireMember";

export default function MemberSpotlightPage() {
  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <RequireMember>
        <section className="pt-32 sm:pt-40 pb-24 px-5 sm:px-10 max-w-3xl mx-auto">
          <p className="font-body text-[11px] font-semibold uppercase tracking-[0.35em] text-[#1F6F6B] mb-4">
            New This Week
          </p>
          <h1 className="font-display font-semibold text-3xl sm:text-4xl mb-5">
            Member Spotlight
          </h1>
          <p className="text-sm sm:text-base text-[#B8B2A2] leading-relaxed">
            A recurring feature recognising members, celebrating achievements and showcasing
            community contributions. The first spotlight is being prepared.
          </p>
        </section>
      </RequireMember>
    </div>
  );
}
