"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Role } from "@/lib/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student"); // role decides what you can do (mentor creates, student joins)
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setBusy(true);
    try {
      await register(name, email, password, role);
      router.push("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <form onSubmit={submit} className="panel w-full space-y-4 p-6">
        <h1 className="text-lg font-semibold">Create your account</h1>
        <label className="block text-sm">Name
          <input className="input mt-1" required value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">Email
          <input className="input mt-1" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">Password (6+ characters)
          <input className="input mt-1" type="password" minLength={6} required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <fieldset className="text-sm">
          <legend className="mb-1">I am a</legend>
          <div className="flex gap-2">
            {(["student", "mentor"] as Role[]).map((r) => (
              <label key={r} className={`flex-1 cursor-pointer rounded-md border px-3 py-2 text-center ${role === r ? "border-accent bg-accent-soft" : "border-line"}`}>
                <input type="radio" className="sr-only" checked={role === r} onChange={() => setRole(r)} />
                {r}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm text-warn">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating account" : "Create account"}</button>
        <p className="text-sm text-muted">Already registered? <Link className="text-accent underline" href="/login">Log in</Link></p>
      </form>
    </main>
  );
}
