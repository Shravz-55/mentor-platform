"use client";
/**
 * Opens ONE WebSocket to the backend room for a session and keeps it alive
 * while the component is mounted. Everything real-time (code, chat, video
 * signaling) travels through this single connection.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { WS_URL } from "@/lib/config";

export type SocketStatus = "connecting" | "open" | "closed" | "rejected";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Message = Record<string, any>;

export function useSessionSocket(
  sessionId: string,
  token: string | null,             // pass null to stay disconnected
  onMessage: (msg: Message) => void // called for every message from the server
) {
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const wsRef = useRef<WebSocket | null>(null);

  // Keep the latest callback in a ref so the socket never has to reconnect when it changes
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    if (!token) return;
    const ws = new WebSocket(`${WS_URL}/ws/session/${sessionId}?token=${token}`);
    wsRef.current = ws;
    setStatus("connecting");

    // "wsRef.current === ws" ignores events from an old socket (React dev mode mounts twice)
    ws.onopen = () => { if (wsRef.current === ws) setStatus("open"); };
    ws.onmessage = (e) => { if (wsRef.current === ws) handlerRef.current(JSON.parse(e.data)); };
    ws.onclose = (e) => {
      if (wsRef.current !== ws) return;
      // 4401/4403 are the codes our backend uses for "not logged in" / "not your session"
      setStatus(e.code === 4401 || e.code === 4403 ? "rejected" : "closed");
    };

    return () => { wsRef.current = null; ws.close(); };
  }, [sessionId, token]);

  // Send a JSON message (ignored if the socket isn't open yet)
  const send = useCallback((data: Message) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) wsRef.current.send(JSON.stringify(data));
  }, []);

  return { status, send };
}
