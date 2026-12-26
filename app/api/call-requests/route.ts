import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServer } from "@/lib/supabase-server";
import { createCallRequest, hasOpenCallRequest } from "@/lib/call-request-store";
import { sendCallRequestAdminNotification } from "@/lib/email";

export async function POST(req: NextRequest) {
  const supabaseAuth = await getSupabaseServer();
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  }

  try {
    const { reason, preferredAvailability } = (await req.json()) as {
      reason: string;
      preferredAvailability?: string | null;
    };

    if (!reason?.trim()) {
      return NextResponse.json({ error: "A reason is required." }, { status: 400 });
    }

    if (await hasOpenCallRequest(user.email)) {
      return NextResponse.json(
        { error: "You already have a call request pending or scheduled." },
        { status: 409 }
      );
    }

    const record = await createCallRequest({
      email: user.email,
      reason: reason.trim(),
      preferredAvailability: preferredAvailability?.trim() || null,
    });

    if (!record) {
      return NextResponse.json({ error: "Couldn't submit your request." }, { status: 500 });
    }

    // Never blocks the response — same non-throwing pattern as every
    // other notification email in lib/email.ts.
    await sendCallRequestAdminNotification({ email: user.email, reason: record.reason });

    return NextResponse.json({ ok: true, request: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error submitting your request." }, { status: 500 });
  }
}
