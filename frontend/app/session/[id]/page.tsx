"use client";
/**
 * The live session room. It connects the 3 real-time features to ONE WebSocket:
 *   - shared code editor  (messages of type "code")
 *   - chat                (type "chat")
 *   - video signaling     (types "offer" / "answer" / "ice")
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Header from "@/components/Header";
import CodeEditor from "@/components/CodeEditor";
import ChatPanel from "@/components/ChatPanel";
import VideoPanel from "@/components/VideoPanel";
import { useAuth } from "@/lib/auth";
import { api, ChatMessage, Session } from "@/lib/api";
import { useSessionSocket } from "@/hooks/useSessionSocket";
import { useWebRTC } from "@/hooks/useWebRTC";

const STARTER_CODE = "# Write code together\nprint('Hello, mentor!')\n";

export default function SessionPage() {
  const { id } = useParams<{ id: string }>();
  const { user, token, loading } = useAuth();
  const router = useRouter();

  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState("");
  const [code, setCode] = useState(STARTER_CODE);
  const [language, setLanguage] = useState("python");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [peerOnline, setPeerOnline] = useState(false);
  const [ended, setEnded] = useState(false);

  const lastRemoteCode = useRef<string | null>(null);              // used to avoid echoing remote edits back
  const sendTimer = useRef<ReturnType<typeof setTimeout>>();       // throttle timer for code updates
  const rtcRef = useRef<ReturnType<typeof useWebRTC> | null>(null); // lets the socket handler reach WebRTC

  // ---- Redirect to login if not logged in
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  // ---- Load session details (also checks you are allowed in)
  useEffect(() => {
    if (!token) return;
    api<Session>(`/sessions/${id}`, { token })
      .then((s) => { setSession(s); setEnded(s.status === "ended"); })
      .catch((e) => setError((e as Error).message));
  }, [id, token]);

  // ---- Handle every message the server sends us
  function handleServerMessage(m: Record<string, any>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    switch (m.type) {
      case "init": // first message: current code + chat history + is the other person here?
        if (m.code) { lastRemoteCode.current = m.code; setCode(m.code); }
        setMessages(m.messages);
        setPeerOnline(m.peers > 0);
        break;
      case "peer-joined": // the other person arrived -> we (already here) start the video call
        setPeerOnline(true);
        rtcRef.current?.startCall();
        break;
      case "peer-left":
        setPeerOnline(false);
        rtcRef.current?.closeCall();
        break;
      case "code": // other person edited the code
        lastRemoteCode.current = m.code;
        setCode(m.code);
        if (m.language) setLanguage(m.language);
        break;
      case "chat":
        setMessages((prev) => [...prev, m as ChatMessage]);
        break;
      case "offer": case "answer": case "ice": // video signaling
        rtcRef.current?.handleSignal(m);
        break;
      case "session-ended":
        setEnded(true);
        break;
    }
  }

  // Connect only when the session loaded and is not over
  const { status, send } = useSessionSocket(id, session && !ended ? token : null, handleServerMessage);
  const rtc = useWebRTC(send);
  rtcRef.current = rtc;

  // ---- Local edits -> send to the other person (throttled: at most once per 300 ms)
  function pushCode(value: string, lang: string) {
    clearTimeout(sendTimer.current);
    sendTimer.current = setTimeout(() => send({ type: "code", code: value, language: lang }), 300);
  }
  function onCodeChange(value: string) {
    setCode(value);
    if (value === lastRemoteCode.current) return; // this change came FROM the other person, don't echo it
    pushCode(value, language);
  }
  function onLanguageChange(lang: string) {
    setLanguage(lang);
    pushCode(code, lang);
  }

  function endSession() {
    send({ type: "end" });
    router.push("/dashboard");
  }

  // ---- Render
  if (error) return (
    <><Header /><main className="mx-auto max-w-xl p-6"><p role="alert" className="text-warn">{error}</p>
      <Link className="text-accent underline" href="/dashboard">Back to dashboard</Link></main></>
  );
  if (!user || !session) return <p className="p-6 text-sm text-muted">Loading session</p>;
  if (ended) return (
    <><Header /><main className="mx-auto max-w-xl p-6 space-y-3">
      <h1 className="text-lg font-semibold">This session has ended</h1>
      <Link className="btn-primary" href="/dashboard">Back to dashboard</Link></main></>
  );

  const names: Record<string, string> = {};
  if (session.mentor_name) names[session.mentor_id] = session.mentor_name;
  if (session.student_id && session.student_name) names[session.student_id] = session.student_name;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl space-y-3 px-4 py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm">
            <span className="font-medium">{session.mentor_name} with {session.student_name ?? "a student"}</span>
            <span className={`ml-3 ${status === "open" ? "text-ok" : "text-warn"}`}>
              {status === "open" ? (peerOnline ? "Both online" : "You are online") : status === "rejected" ? "Not allowed in this room" : "Connecting"}
            </span>
          </div>
          <button className="btn-danger" onClick={endSession}>End session</button>
        </div>

        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]" style={{ minHeight: "70vh" }}>
          <CodeEditor code={code} language={language} onCodeChange={onCodeChange} onLanguageChange={onLanguageChange} />
          <div className="flex flex-col gap-3">
            <VideoPanel
              localStream={rtc.localStream} remoteStream={rtc.remoteStream} connected={rtc.connected}
              peerOnline={peerOnline} mediaError={rtc.mediaError} micOn={rtc.micOn} camOn={rtc.camOn}
              onToggleMic={() => rtc.toggle("audio")} onToggleCam={() => rtc.toggle("video")}
            />
            <ChatPanel messages={messages} myId={user.id} names={names} onSend={(t) => send({ type: "chat", message: t })} />
          </div>
        </div>
      </main>
    </>
  );
}
