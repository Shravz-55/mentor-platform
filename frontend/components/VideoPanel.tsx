"use client";
import { useEffect, useRef } from "react";

interface Props {
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  connected: boolean;
  peerOnline: boolean;
  mediaError: string | null;
  micOn: boolean;
  camOn: boolean;
  onToggleMic: () => void;
  onToggleCam: () => void;
}

/** Shows the other person's video large and your own in a small corner. */
export default function VideoPanel(p: Props) {
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);

  // A <video> element only plays a stream when we set its srcObject
  useEffect(() => { if (localRef.current) localRef.current.srcObject = p.localStream; }, [p.localStream]);
  useEffect(() => { if (remoteRef.current) remoteRef.current.srcObject = p.remoteStream; }, [p.remoteStream]);

  const waitingText = !p.peerOnline ? "Waiting for the other person to join" : "Connecting video";

  return (
    <div className="panel overflow-hidden">
      <div className="relative aspect-video bg-ink">
        <video ref={remoteRef} autoPlay playsInline className="h-full w-full object-cover" />
        {!p.connected && (
          <div className="absolute inset-0 flex items-center justify-center px-4 text-center text-sm text-white/80">
            {p.mediaError ?? waitingText}
          </div>
        )}
        {/* muted = true so you don't hear your own voice */}
        <video ref={localRef} autoPlay playsInline muted
          className="absolute bottom-2 right-2 h-20 w-28 rounded-md border border-white/40 bg-black object-cover" />
      </div>
      <div className="flex gap-2 p-2">
        <button className="btn-ghost" onClick={p.onToggleMic}>{p.micOn ? "Mute mic" : "Unmute mic"}</button>
        <button className="btn-ghost" onClick={p.onToggleCam}>{p.camOn ? "Turn camera off" : "Turn camera on"}</button>
      </div>
    </div>
  );
}
