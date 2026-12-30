"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Nav from "@/components/Nav";
import RequireMember from "@/components/RequireMember";
import CallRoom from "@/components/CallRoom";

interface TokenResponse {
  token: string;
  url: string;
  roomName: string;
}

export default function MemberCallPage() {
  return (
    <div className="min-h-screen bg-[#12151A] text-[#F1ECDF] font-body">
      <Nav />
      <RequireMember>
        <CallPageInner />
      </RequireMember>
    </div>
  );
}

function CallPageInner() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<TokenResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [left, setLeft] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/calls/${params.id}/token`);
        const json = await res.json();
        if (!res.ok) {
          setError(json.error ?? "Couldn't join this call.");
          return;
        }
        setData(json);
      } catch {
        setError("Network error — please try again.");
      }
    })();
  }, [params.id]);

  if (left) {
    return (
      <section className="pt-32 pb-20 px-5 max-w-md mx-auto text-center">
        <p className="text-sm text-[#B8B2A2]">You left the call.</p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="pt-32 pb-20 px-5 max-w-md mx-auto text-center">
        <p className="text-sm text-[#E0716B]">{error}</p>
      </section>
    );
  }

  if (!data) {
    return (
      <section className="pt-32 pb-20 px-5 max-w-md mx-auto text-center">
        <p className="text-sm text-[#B8B2A2]">Connecting…</p>
      </section>
    );
  }

  return (
    <section className="pt-28 pb-20 px-5 sm:px-10 max-w-2xl mx-auto">
      <h1 className="font-display text-2xl mb-6">Your Call</h1>
      <CallRoom
        token={data.token}
        url={data.url}
        myLabel="You"
        remoteIdentities={["avatar"]}
        onLeave={() => setLeft(true)}
      />
    </section>
  );
}
