"use client";
import Link from "next/link";
import { useAuth } from "@/lib/auth";

/** Top bar shown on logged-in pages: product name, who you are, logout. */
export default function Header() {
  const { user, logout } = useAuth();
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <Link href="/dashboard" className="text-base font-semibold tracking-tight">Pairdesk</Link>
        {user && (
          <div className="flex items-center gap-3 text-sm">
            <span className="text-muted">{user.name} · {user.role}</span>
            <button className="btn-ghost" onClick={logout}>Log out</button>
          </div>
        )}
      </div>
    </header>
  );
}
