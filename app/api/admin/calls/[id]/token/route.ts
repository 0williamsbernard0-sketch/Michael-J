import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { mintCallToken, callRoomName } from "@/lib/livekit-token";

/** See app/api/admin/pending-signups/route.ts for the auth caveats. */
function isAuthorized(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;
  return req.headers.get("x-admin-secret") === secret;
}

// Same param-shape caveat as app/api/calls/[id]/token/route.ts.
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const supabase = getSupabaseAdmin();
  const { data: callRequest, error } = await supabase
    .from("call_requests")
    .select()
    .eq("id", params.id)
    .maybeSingle();

  if (error || !callRequest) {
    return NextResponse.json({ error: "Call request not found." }, { status: 404 });
  }

  try {
    const roomName = callRoomName(callRequest.id);
    // Identity MUST be exactly "host" — the Colab worker's
    // on_track handler only reads tracks from a participant whose
    // identity is literally "host" and ignores everyone else.
    const token = await mintCallToken({ roomName, identity: "host", name: "Host" });

    return NextResponse.json({
      token,
      url: process.env.LIVEKIT_URL,
      roomName,
    });
  } catch (err) {
    console.error("Failed to mint host call token:", err);
    return NextResponse.json({ error: "Server error starting the call." }, { status: 500 });
  }
}
