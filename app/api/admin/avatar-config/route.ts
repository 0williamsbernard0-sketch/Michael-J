import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getAvatarConfig, setAvatarConfig } from "@/lib/avatar-config-store";

/** See app/api/admin/pending-signups/route.ts for the auth caveats. */
function isAuthorized(req: NextRequest) {
  const secret = process.env.ADMIN_SECRET;
  if (!secret) return false;
  return req.headers.get("x-admin-secret") === secret;
}

// Short-lived on purpose — unlike message attachments (30-day links
// shared with members), this URL is only ever used to render the
// photo inside the admin screen itself, generated fresh on every load.
const SIGNED_URL_TTL_SECONDS = 60 * 5;

export async function GET(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const config = await getAvatarConfig();
  if (!config) {
    return NextResponse.json({ config: null });
  }

  const supabase = getSupabaseAdmin();
  const { data: signed, error } = await supabase.storage
    .from("avatar-config")
    .createSignedUrl(config.referenceImagePath, SIGNED_URL_TTL_SECONDS);

  if (error || !signed) {
    return NextResponse.json({ error: "Couldn't load the current avatar image." }, { status: 500 });
  }

  return NextResponse.json({
    config: {
      imageUrl: signed.signedUrl,
      updatedBy: config.updatedBy,
      updatedAt: config.updatedAt,
    },
  });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ error: "The reference file must be an image." }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const path = `primary/${Date.now()}-${file.name}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("avatar-config")
      .upload(path, Buffer.from(arrayBuffer), { contentType: file.type });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    // Grab the previous path before overwriting, so the now-replaced
    // file can be cleaned up — avatar images shouldn't pile up in
    // storage the way message attachments reasonably can.
    const previous = await getAvatarConfig();

    const updated = await setAvatarConfig({
      referenceImagePath: path,
      updatedBy: "central-admin",
    });

    if (!updated) {
      // Row write failed — remove the orphaned upload rather than
      // leaving a file in storage with no config pointing to it.
      await supabase.storage.from("avatar-config").remove([path]);
      return NextResponse.json({ error: "Couldn't save the new avatar configuration." }, { status: 500 });
    }

    if (previous && previous.referenceImagePath !== path) {
      await supabase.storage.from("avatar-config").remove([previous.referenceImagePath]);
    }

    const { data: signed, error: signError } = await supabase.storage
      .from("avatar-config")
      .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

    if (signError || !signed) {
      return NextResponse.json({ error: "Saved, but couldn't generate a preview URL." }, { status: 500 });
    }

    return NextResponse.json({
      config: {
        imageUrl: signed.signedUrl,
        updatedBy: updated.updatedBy,
        updatedAt: updated.updatedAt,
      },
    });
  } catch (err) {
    console.error("Avatar config upload failed:", err);
    return NextResponse.json({ error: "Server error uploading the avatar image." }, { status: 500 });
  }
}
