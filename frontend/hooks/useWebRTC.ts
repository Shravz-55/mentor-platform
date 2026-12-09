"use client";
/**
 * WebRTC video call between the two people in a session.
 *
 * How it works (the "Python only does signaling" idea from the plan):
 *  1. Both browsers get camera + mic.
 *  2. The person who was ALREADY in the room creates an "offer" when the other joins.
 *  3. The offer, the "answer" and ICE candidates are relayed by our FastAPI WebSocket.
 *  4. After that, video flows directly browser-to-browser (peer-to-peer).
 */
import { useCallback, useEffect, useRef, useState } from "react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Message = Record<string, any>;

// A public STUN server helps two browsers find each other through routers/NAT.
// (For strict corporate networks you'd also add a TURN server later.)
const ICE_SERVERS = [{ urls: "stun:stun.l.google.com:19302" }];

export function useWebRTC(send: (data: Message) => void) {
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [connected, setConnected] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const pcRef = useRef<RTCPeerConnection | null>(null);              // the peer connection
  const streamPromise = useRef<Promise<MediaStream | null> | null>(null); // camera request (made once)
  const pendingIce = useRef<RTCIceCandidateInit[]>([]);              // ICE that arrived too early
  const sendRef = useRef(send);
  sendRef.current = send;

  // Ask for camera/mic only once, no matter how many times this is called
  const getLocalStream = useCallback(() => {
    if (!streamPromise.current) {
      streamPromise.current = navigator.mediaDevices
        .getUserMedia({ video: true, audio: true })
        .then((s) => { setLocalStream(s); return s; })
        .catch(() => {
          setMediaError("Camera or microphone is blocked. Allow access in your browser and reload.");
          return null;
        });
    }
    return streamPromise.current;
  }, []);

  // Start camera as soon as the session page opens
  useEffect(() => {
    getLocalStream();
    return () => {
      // Cleanup when leaving the page: stop camera and close the call
      streamPromise.current?.then((s) => s?.getTracks().forEach((t) => t.stop()));
      streamPromise.current = null;
      pcRef.current?.close();
      pcRef.current = null;
    };
  }, [getLocalStream]);

  // Create the RTCPeerConnection and attach our camera tracks to it
  const createPC = useCallback(async () => {
    if (pcRef.current) return pcRef.current;
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    // Every network route the browser discovers is sent to the other person
    pc.onicecandidate = (e) => { if (e.candidate) sendRef.current({ type: "ice", candidate: e.candidate }); };
    // When the other person's video arrives, show it
    pc.ontrack = (e) => setRemoteStream(e.streams[0]);
    pc.onconnectionstatechange = () => setConnected(pc.connectionState === "connected");

    const stream = await getLocalStream();
    stream?.getTracks().forEach((t) => pc.addTrack(t, stream));
    return pc;
  }, [getLocalStream]);

  // Throw away the current call (used when the other person leaves/rejoins)
  const closeCall = useCallback(() => {
    pcRef.current?.close();
    pcRef.current = null;
    pendingIce.current = [];
    setRemoteStream(null);
    setConnected(false);
  }, []);

  // CALLER side: create an offer and send it
  const startCall = useCallback(async () => {
    closeCall();
    const pc = await createPC();
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    sendRef.current({ type: "offer", sdp: offer.sdp });
  }, [closeCall, createPC]);

  // Apply ICE candidates that arrived before the connection was ready
  async function flushPendingIce(pc: RTCPeerConnection) {
    for (const c of pendingIce.current) await pc.addIceCandidate(c);
    pendingIce.current = [];
  }

  // Handle offer / answer / ice messages coming from the other person
  const handleSignal = useCallback(async (msg: Message) => {
    if (msg.type === "offer") {
      // CALLEE side: accept the offer and reply with an answer
      closeCall();
      const pc = await createPC();
      await pc.setRemoteDescription({ type: "offer", sdp: msg.sdp });
      await flushPendingIce(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      sendRef.current({ type: "answer", sdp: answer.sdp });
    } else if (msg.type === "answer") {
      const pc = pcRef.current;
      if (!pc) return;
      await pc.setRemoteDescription({ type: "answer", sdp: msg.sdp });
      await flushPendingIce(pc);
    } else if (msg.type === "ice") {
      const pc = pcRef.current;
      // Can only add candidates after the remote description is set; otherwise queue them
      if (pc?.remoteDescription) await pc.addIceCandidate(msg.candidate);
      else pendingIce.current.push(msg.candidate);
    }
  }, [closeCall, createPC]);

  // Mute / hide camera by disabling the tracks (the connection stays up)
  const toggle = useCallback((kind: "audio" | "video") => {
    const tracks = kind === "audio" ? localStream?.getAudioTracks() : localStream?.getVideoTracks();
    const next = !(tracks?.[0]?.enabled ?? true);
    tracks?.forEach((t) => (t.enabled = next));
    if (kind === "audio") setMicOn(next); else setCamOn(next);
  }, [localStream]);

  return { localStream, remoteStream, connected, mediaError, micOn, camOn, startCall, closeCall, handleSignal, toggle };
}
