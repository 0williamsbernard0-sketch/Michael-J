import { getSupabaseAdmin } from "@/lib/supabase-admin";

/**
 * Avatar configuration store — backed by the Supabase `avatar_config`
 * table (see migrations/001_call_request_system.sql). Exactly one row
 * ever exists (singleton_key = 'primary', unique), per the brief's
 * "only one primary reference image should be configured."
 *
 * reference_image_path is a path inside the private `avatar-config`
 * storage bucket, never a public URL — callers must generate a
 * short-lived signed URL to actually display or fetch the image.
 *
 * Service-role only; import this from API routes, never a
 * "use client" component.
 */

export interface AvatarConfigRecord {
  id: string;
  referenceImagePath: string;
  updatedBy: string;
  updatedAt: string;
}

function toRecord(row: {
  id: string;
  reference_image_path: string;
  updated_by: string;
  updated_at: string;
}): AvatarConfigRecord {
  return {
    id: row.id,
    referenceImagePath: row.reference_image_path,
    updatedBy: row.updated_by,
    updatedAt: row.updated_at,
  };
}

export async function getAvatarConfig(): Promise<AvatarConfigRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("avatar_config")
    .select()
    .eq("singleton_key", "primary")
    .maybeSingle();

  if (error) {
    console.error("getAvatarConfig failed:", error);
    return null;
  }
  return data ? toRecord(data) : null;
}

/**
 * Upserts the one singleton row. Replaces whatever reference image was
 * configured before — there is deliberately no way to hold more than
 * one, matching "only one primary reference image should be
 * configured" in the brief.
 */
export async function setAvatarConfig(params: {
  referenceImagePath: string;
  updatedBy: string;
}): Promise<AvatarConfigRecord | null> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("avatar_config")
    .upsert(
      {
        singleton_key: "primary",
        reference_image_path: params.referenceImagePath,
        updated_by: params.updatedBy,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "singleton_key" }
    )
    .select()
    .single();

  if (error) {
    console.error("setAvatarConfig failed:", error);
    return null;
  }
  return toRecord(data);
}
