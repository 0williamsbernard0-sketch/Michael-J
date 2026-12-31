"use client";

import { useEffect, useRef, useState } from "react";
import {
  Room,
  RoomEvent,
  Track,
  type RemoteTrack,
  type RemoteTrackPublication,
  type RemoteParticipant,
} from "livekit-client";

interface CallRoomProps {
  token: string;
  url: string;
  myLabel: string;
  /**
   * Only these remote identities are ever attached/rendered — everyone
   * else present in the room is ignored by this component, even though
   * LiveKit delivers their tracks too. This is what keeps a member from
   * ever seeing or hearing the real "host" feed directly: the member
   * page passes remoteIdentities={["avatar"]}, so only the Colab
   * worker's synthesized video/audio ever gets attached, never the
   * operator's raw camera/mic.
   */
  remoteIdentities: string[];
  onLeave?: () => void;
}

/**
 * Requires `livekit-client` — add it with:
 *   npm install livekit-client
 */
export default function CallRoom({ token, url, myLabel, remoteIdentities, onLeave }: CallRoomProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const roomRef = useRef<Room | null>(null);
  const [connected, setConnected] = useState(false);
  const [remoteLabel, setRemoteLabel] = useState("Waiting to connect…");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const room = new Room();
    roomRef.current = room;

    const attachRemote = (
      track: RemoteTrack,
      _publication: RemoteTrackPublication,
      participant: RemoteParticipant
    ) => {
      if (!remoteIdentities.includes(participant.identity)) return;
      if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
        track.attach(remoteVideoRef.current);
      } else if (track.kind === Track.Kind.Audio && remoteAudioRef.current) {
        track.attach(remoteAudioRef.current);
      }
      setRemoteLabel(participant.name || participant.identity);
    };

    room.on(RoomEvent.TrackSubscribed, attachRemote);
    room.on(RoomEvent.Disconnected, () => {
      if (mounted) setConnected(false);
    });

    (async () => {
      try {
        await room.connect(url, token);
        if (!mounted) return;

        await room.localParticipant.enableCameraAndMicrophone();

        const videoPub = Array.from(room.localParticipant.videoTrackPublications.values())[0];
        if (videoPub?.track && localVideoRef.current) {
          videoPub.track.attach(localVideoRef.current);
        }

        setConnected(true);
      } catch (err) {
        console.error("Failed to join call:", err);
        if (mounted) {
          setError(err instanceof Error ? err.message : "Couldn't join the call.");
        }
      }
    })();

    return () => {
      mounted = false;
      room.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, url]);

  const toggleMic = async () => {
    const next = !micOn;
    await roomRef.current?.localParticipant.setMicrophoneEnabled(next);
    setMicOn(next);
  };

  const toggleCam = async () => {
    const next = !camOn;
    await roomRef.current?.localParticipant.setCameraEnabled(next);
    setCamOn(next);
  };

  const leave = () => {
    roomRef.current?.disconnect();
    onLeave?.();
  };

  if (error) {
    return <p className="text-sm text-[#E0716B]">{error}</p>;
  }

  return (
    <div className="space-y-4">
      {/*
        aspect-[5/8] matches the narrower, more portrait frame requested
        (close to a phone-selfie crop) rather than the avatar worker's
        actual 480x640 (3:4) output. Because 3:4 is wider than 5:8,
        object-contain will letterbox the video (thin empty bars above
        and below) instead of cropping it — that's expected here, not a
        bug: object-contain is kept because object-cover previously
        cropped the top of the head off when the box and stream ratios
        didn't match. To eliminate the letterboxing entirely, the
        worker's own output resolution would need to actually render at
        5:8, rather than fixing it here.
      */}
      <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black aspect-[5/8] max-w-sm mx-auto">
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
        <audio ref={remoteAudioRef} autoPlay />
        <p className="absolute bottom-2 left-3 text-xs text-white/80 bg-black/50 px-2 py-1 rounded">
          {connected ? remoteLabel : "Connecting…"}
        </p>
        {/*
          Reference image shows the self-view inset as a PORTRAIT tile
          with generously rounded "squircle" corners — matching the main
          video's own shape, not a small landscape rectangle. Changed
          aspect-video (16:9) -> aspect-[5/8] (same ratio as the main
          frame) and rounded-md -> rounded-2xl to match.
        */}
        <div className="absolute top-2 right-2 w-28 aspect-[5/8] rounded-2xl overflow-hidden border border-white/20 bg-black">
          {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        </div>
        <p className="absolute top-2 left-3 text-[10px] uppercase tracking-wider text-white/60 bg-black/40 px-1.5 py-0.5 rounded">
          {myLabel}
        </p>
      </div>

      <div className="flex gap-2 justify-center">
        <button
          onClick={toggleMic}
          className="rounded-md border border-white/20 px-4 py-2 text-xs uppercase tracking-wider hover:border-[#C9A227] hover:text-[#C9A227] transition"
        >
          {micOn ? "Mute Mic" : "Unmute Mic"}
        </button>
        <button
          onClick={toggleCam}
          className="rounded-md border border-white/20 px-4 py-2 text-xs uppercase tracking-wider hover:border-[#C9A227] hover:text-[#C9A227] transition"
        >
          {camOn ? "Turn Camera Off" : "Turn Camera On"}
        </button>
        <button
          onClick={leave}
          className="rounded-md border border-[#E0716B]/50 text-[#E0716B] px-4 py-2 text-xs uppercase tracking-wider hover:bg-[#E0716B]/10 transition"
        >
          Leave Call
        </button>
      </div>
    </div>
  );
}