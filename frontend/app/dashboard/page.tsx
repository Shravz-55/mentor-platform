"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Header from "@/components/Header";
import { useAuth } from "@/lib/auth";
import { api, Session } from "@/lib/api";

const STATUS_STYLE: Record<string, string> = {
  waiting: "text-warn", active: "text-ok", ended: "text-muted",
};

export default function DashboardPage() {
  const { user, token, loading } = useAuth();
  const router = useRouter();
  const [sessions, setSessions] = useState<Session[]>([]);
  const [joinId, setJoinId] = useState("");
  const [error, setError] = useState("");

  // Not logged in? go to login
  useEffect(() => { if (!loading && !user) router.replace("/login"); }, [loading, user, router]);

  // Load "my sessions" from the backend
  const refresh = useCallback(async () => {
    if (!token) return;
    setSessions(await api<Session[]>("/sessions/mine", { token }));
  }, [token]);
  useEffect(() => { refresh().catch(() => {}); }, [refresh]);

  // MENTOR: create a session and open it
  async function createSession() {
    setError("");
    try {
      const s = await api<Session>("/sessions/create", { method: "POST", token });
      router.push(`/session/${s.id}`);
    } catch (e) { setError((e as Error).message); }
  }

  // STUDENT: join with the id the mentor shared
  async function joinSession(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    try {
      const s = await api<Session>("/sessions/join", { method: "POST", token, body: { session_id: joinId.trim() } });
      router.push(`/session/${s.id}`);
    } catch (err) { setError((err as Error).message); }
  }

  if (!user) return <p className="p-6 text-sm text-muted">Loading</p>;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <section className="panel p-5">
          {user.role === "mentor" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-semibold">Start a session</h1>
                <p className="text-sm text-muted">You get a session ID to send to your student.</p>
              </div>
              <button className="btn-primary" onClick={createSession}>New session</button>
            </div>
          ) : (
            <form onSubmit={joinSession} className="space-y-2">
              <h1 className="text-lg font-semibold">Join a session</h1>
              <p className="text-sm text-muted">Paste the session ID your mentor sent you.</p>
              <div className="flex gap-2">
                <input className="input font-mono" required placeholder="Session ID" value={joinId} onChange={(e) => setJoinId(e.target.value)} />
                <button className="btn-primary">Join</button>
              </div>
            </form>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-warn">{error}</p>}
        </section>

        <section>
          <h2 className="mb-2 text-base font-semibold">Your sessions</h2>
          {sessions.length === 0 ? (
            <p className="text-sm text-muted">Nothing here yet. {user.role === "mentor" ? "Create your first session above." : "Join one with an ID."}</p>
          ) : (
            <ul className="panel divide-y divide-line">
              {sessions.map((s) => (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                  <div>
                    <div>{s.mentor_name} with {s.student_name ?? "no student yet"}</div>
                    <div className="font-mono text-xs text-muted">{s.id}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={STATUS_STYLE[s.status]}>{s.status}</span>
                    {user.role === "mentor" && s.status !== "ended" && (
                      <button className="btn-ghost" onClick={() => navigator.clipboard.writeText(s.id)}>Copy ID</button>
                    )}
                    {s.status !== "ended" && <Link className="btn-primary" href={`/session/${s.id}`}>Open</Link>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
