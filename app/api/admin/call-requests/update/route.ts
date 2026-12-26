import { NextRequest, NextResponse } from "next/server";
import {
  scheduleCallRequest,
  declineCallRequest,
  cancelCallRequest,
  markCallCompleted,
  markCallMissed,
} from "@/lib/call-request-store";
import { sendCallScheduledEmail, sendCallDeclinedEmail } from "@/lib/email";

/** See app/api/admin/pending-signups/route.ts for the auth caveats. */
function isAuthorized(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;
  return req.headers.get("x-admin-secret") === secret;
}

type Action = "schedule" | "decline" | "cancel" | "complete" | "missed";

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const { id, action, scheduledAt, adminNotes } = (await req.json()) as {
      id: string;
      action: Action;
      scheduledAt?: string;
      adminNotes?: string | null;
    };

    if (!id || !action) {
      return NextResponse.json({ error: "id and action are required." }, { status: 400 });
    }

    let record = null;

    switch (action) {
      case "schedule":
        if (!scheduledAt) {
          return NextResponse.json(
            { error: "scheduledAt is required to schedule a call." },
            { status: 400 }
          );
        }
        record = await scheduleCallRequest(id, scheduledAt, adminNotes);
        break;
      case "decline":
        record = await declineCallRequest(id, adminNotes);
        break;
      case "cancel":
        record = await cancelCallRequest(id, adminNotes);
        break;
      case "complete":
        record = await markCallCompleted(id);
        break;
      case "missed":
        record = await markCallMissed(id);
        break;
      default:
        return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }

    if (!record) {
      return NextResponse.json({ error: "Call request not found." }, { status: 404 });
    }

    // Notifications never block the response, matching every other
    // email call in this codebase.
    if (action === "schedule" && record.scheduledAt) {
      await sendCallScheduledEmail({ email: record.email, scheduledAt: record.scheduledAt });
    } else if (action === "decline") {
      await sendCallDeclinedEmail({ email: record.email });
    }

    return NextResponse.json({ request: record });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Server error updating call request." }, { status: 500 });
  }
}
