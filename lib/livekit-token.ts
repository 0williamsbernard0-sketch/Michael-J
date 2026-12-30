import { AccessToken } from "livekit-server-sdk";

/**
 * Mints a short-lived LiveKit room-join token, server-side only.
 * Needs LIVEKIT_API_KEY / LIVEKIT_API_SECRET (already in your Vercel env
 * vars). These must never reach the client — only the signed token and
 * the (non-secret) LIVEKIT_URL are ever sent to the browser.
 *
 * The Colab avatar worker mints its own "avatar" token the same way,
 * directly against the LiveKit API, using the same key pair pasted in
 * at runtime — this file is the web app's equivalent of that.
 *
 * Requires `livekit-server-sdk` — add it with:
 *   npm install livekit-server-sdk
 */
export async function mintCallToken(params: {
  roomName: string;
  identity: string;
  name?: string;
  ttlSeconds?: number;
}): Promise<string> {
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;
  if (!apiKey || !apiSecret) {
    throw new Error("LIVEKIT_API_KEY / LIVEKIT_API_SECRET are not set.");
  }

  const token = new AccessToken(apiKey, apiSecret, {
    identity: params.identity,
    name: params.name,
    ttl: params.ttlSeconds ?? 60 * 60, // 1 hour
  });
  token.addGrant({
    room: params.roomName,
    roomJoin: true,
    canPublish: true,
    canSubscribe: true,
  });
  return token.toJwt();
}

/**
 * Must exactly match the naming the Colab worker's notebook comment
 * describes: "room name is `call-` plus the request id."
 */
export function callRoomName(callRequestId: string) {
  return `call-${callRequestId}`;
}
