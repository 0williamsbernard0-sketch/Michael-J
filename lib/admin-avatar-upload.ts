export interface AvatarConfigView {
  imageUrl: string;
  updatedBy: string;
  updatedAt: string;
}

export async function fetchAvatarConfig(secret: string): Promise<AvatarConfigView | null> {
  const res = await fetch("/api/admin/avatar-config", {
    headers: { "x-admin-secret": secret },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Couldn't load avatar configuration.");
  }
  return data.config ?? null;
}

export async function uploadAvatarConfig(file: File, secret: string): Promise<AvatarConfigView> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch("/api/admin/avatar-config", {
    method: "POST",
    headers: { "x-admin-secret": secret },
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error ?? "Upload failed.");
  }
  return data.config;
}
