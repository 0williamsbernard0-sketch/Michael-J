import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase-server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { mintCallToken, callRoomName } from "@/lib/livekit-token";

// Can join 15 minutes before the scheduled time; the room stays open for
// 2 hours after, as a generous grace window for a running-long call.
const JOIN_WINDOW_BEFORE_MS = 15 * 60 * 1000;
const JOIN_WINDOW_AFTER_MS = 2 * 60 * 60 * 1000;

// NOTE: this assumes the synchronous `{ params: { id: string } }` route
// param shape (Next.js 13/14). If your Next.js version expects
// `{ params: Promise<{ id: string }> }` (Next 15+), change the
// destructuring to `const { id } = await params;` instead.
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const supabaseAuth = await getSupabaseServer();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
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
  if (callRequest.email.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.json({ error: "This call isn't yours." }, { status: 403 });
  }
  if (callRequest.status !== "scheduled" || !callRequest.scheduled_at) {
    return NextResponse.json({ error: "This call isn't scheduled." }, { status: 409 });
  }

  const scheduledAt = new Date(callRequest.scheduled_at).getTime();
  const now = Date.now();
  if (now < scheduledAt - JOIN_WINDOW_BEFORE_MS) {
    return NextResponse.json(
      { error: "It's not time yet — you can join 15 minutes before the scheduled time." },
      { status: 409 }
    );
  }
  if (now > scheduledAt + JOIN_WINDOW_AFTER_MS) {
    return NextResponse.json({ error: "This call's window has passed." }, { status: 409 });
  }

  try {
    const roomName = callRoomName(callRequest.id);
    const token = await mintCallToken({ roomName, identity: "member", name: "Member" });

    return NextResponse.json({
      token,
      url: process.env.LIVEKIT_URL,
      roomName,
    });
  } catch (err) {
    console.error("Failed to mint member call token:", err);
    return NextResponse.json({ error: "Server error starting the call." }, { status: 500 });
  }
}
