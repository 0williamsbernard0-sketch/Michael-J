import { NextRequest, NextResponse } from "next/server";
import { listPendingCallRequests } from "@/lib/call-request-store";

/** See app/api/admin/pending-signups/route.ts for the auth caveats. */
function isAuthorized(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;
  return req.headers.get("x-admin-secret") === secret;
}

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const requests = await listPendingCallRequests();
  return NextResponse.json({ requests });
}
