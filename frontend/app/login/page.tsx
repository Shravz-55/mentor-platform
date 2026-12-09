"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();           // stop the browser reloading the page
    setError(""); setBusy(true);
    try {
      await login(email, password);
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto grid min-h-screen max-w-5xl items-center gap-10 px-4 md:grid-cols-2">
      <div>
        <h1 className="text-4xl font-semibold leading-tight tracking-tight">One room for mentor and student.</h1>
        <p className="mt-4 max-w-md text-muted">
          Edit code together, talk face to face and keep the chat history of every session.
        </p>
      </div>
      <form onSubmit={submit} className="panel space-y-4 p-6">
        <h2 className="text-lg font-semibold">Log in</h2>
        <label className="block text-sm">Email
          <input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Password
          <input className="input mt-1" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && <p role="alert" className="text-sm text-warn">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Logging in" : "Log in"}</button>
        <p className="text-sm text-muted">New here? <Link className="text-accent underline" href="/register">Create an account</Link></p>
      </form>
    </main>
  );
}
