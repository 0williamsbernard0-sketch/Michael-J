"use client";

import { useEffect, useRef, useState } from "react";
import {
  Room, RoomEvent, Track, VideoPresets,
  type RemoteTrack, type RemoteTrackPublication, type RemoteParticipant,
} from "livekit-client";

interface CallRoomProps {
  token: string;
  url: string;
  myLabel: string;
  /** Only these identities are subscribed to. Member page: ["avatar"]. */
  remoteIdentities: string[];
  onLeave?: () => void;
}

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
    const room = new Room({
      // The worker only needs a modest, steady picture.
      videoCaptureDefaults: { resolution: VideoPresets.h540.resolution },
      publishDefaults: { simulcast: false },
    });
    roomRef.current = room;

    // Download only the people this page shows.
    const want = (publication: RemoteTrackPublication, participant: RemoteParticipant) => {
      if (remoteIdentities.includes(participant.identity)) publication.setSubscribed(true);
    };
    room.on(RoomEvent.TrackPublished, want);

    room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack, _pub, participant) => {
      if (!remoteIdentities.includes(participant.identity)) return;
      if (track.kind === Track.Kind.Video && remoteVideoRef.current) {
        track.attach(remoteVideoRef.current);
      } else if (track.kind === Track.Kind.Audio && remoteAudioRef.current) {
        track.attach(remoteAudioRef.current);
      }
      setRemoteLabel(participant.name || participant.identity);
    });
    room.on(RoomEvent.Disconnected, () => {
      if (mounted) setConnected(false);
    });

    (async () => {
      try {
        await room.connect(url, token, { autoSubscribe: false });
        if (!mounted) return;

        // People who were already in the room.
        room.remoteParticipants.forEach((p) =>
          p.trackPublications.forEach((pub) => want(pub as RemoteTrackPublication, p))
        );

        // The host's raw camera and mic may be received ONLY by the avatar worker.
        if (room.localParticipant.identity === "host") {
          room.localParticipant.setTrackSubscriptionPermissions(false, [
            { participantIdentity: "avatar", allowAll: true },
          ]);
        }

        await room.localParticipant.enableCameraAndMicrophone();

        const videoPub = Array.from(room.localParticipant.videoTrackPublications.values())[0];
        if (videoPub?.track && localVideoRef.current) {
          videoPub.track.attach(localVideoRef.current);
        }
        setConnected(true);
      } catch (err) {
        console.error("Failed to join call:", err);
        if (mounted) setError(err instanceof Error ? err.message : "Couldn't join the call.");
      }
    })();

    return () => {
      mounted = false;
      room.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, url]);

  const toggleMic = async () => {
    await roomRef.current?.localParticipant.setMicrophoneEnabled(!micOn);
    setMicOn(!micOn);
  };

  const toggleCam = async () => {
    await roomRef.current?.localParticipant.setCameraEnabled(!camOn);
    setCamOn(!camOn);
  };

  const leave = () => {
    roomRef.current?.disconnect();
    onLeave?.();
  };

  if (error) return <p className="text-sm text-[#E0716B]">{error}</p>;

  const button =
    "rounded-md border border-white/20 px-4 py-2 text-xs uppercase tracking-wider hover:border-[#C9A227] hover:text-[#C9A227] transition";

  return (
    <div className="space-y-4">
      {/* 5:8 matches the worker's 480x768 output */}
      <div className="relative rounded-lg overflow-hidden border border-white/10 bg-black aspect-[5/8] max-w-sm mx-auto">
        <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
        <audio ref={remoteAudioRef} autoPlay />
        <p className="absolute bottom-2 left-3 text-xs text-white/80 bg-black/50 px-2 py-1 rounded">
          {connected ? remoteLabel : "Connecting…"}
        </p>
        <div className="absolute top-2 right-2 w-28 aspect-[5/8] rounded-2xl overflow-hidden border border-white/20 bg-black">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
        </div>
        <p className="absolute top-2 left-3 text-[10px] uppercase tracking-wider text-white/60 bg-black/40 px-1.5 py-0.5 rounded">
          {myLabel}
        </p>
      </div>

      <div className="flex gap-2 justify-center">
        <button onClick={toggleMic} className={button}>{micOn ? "Mute Mic" : "Unmute Mic"}</button>
        <button onClick={toggleCam} className={button}>{camOn ? "Turn Camera Off" : "Turn Camera On"}</button>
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
