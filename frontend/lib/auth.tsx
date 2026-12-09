"use client";
/**
 * Auth state for the whole app (React Context).
 * Any component can call useAuth() to get the user, token, and login/logout functions.
 * The token is kept in localStorage so the user stays logged in after a refresh.
 */
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { api, Role, TokenResponse, User } from "./api";

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean; // true while we check a saved token on first load
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, role: Role) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // On first load: if a token was saved earlier, ask the backend who it belongs to.
  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (!saved) { setLoading(false); return; }
    api<User>("/auth/me", { token: saved })
      .then((u) => { setToken(saved); setUser(u); })
      .catch(() => localStorage.removeItem("token")) // token expired/invalid
      .finally(() => setLoading(false));
  }, []);

  // Save the token + user after a successful login/register
  function saveAuth(res: TokenResponse) {
    localStorage.setItem("token", res.access_token);
    setToken(res.access_token);
    setUser(res.user);
  }

  async function login(email: string, password: string) {
    saveAuth(await api<TokenResponse>("/auth/login", { method: "POST", body: { email, password } }));
  }

  async function register(name: string, email: string, password: string, role: Role) {
    saveAuth(await api<TokenResponse>("/auth/register", { method: "POST", body: { name, email, password, role } }));
  }

  function logout() {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
