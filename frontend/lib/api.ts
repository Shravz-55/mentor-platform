import { API_URL } from "./config";

// ---- Types that mirror the backend's response shapes (app/schemas.py) ----
export type Role = "mentor" | "student";

export interface User { id: string; email: string; name: string; role: Role; }
export interface TokenResponse { access_token: string; token_type: string; user: User; }

export interface Session {
  id: string;
  mentor_id: string;
  student_id: string | null;
  status: "waiting" | "active" | "ended";
  start_time: string;
  mentor_name: string | null;
  student_name: string | null;
}

export interface ChatMessage { id: string; sender_id: string; message: string; timestamp: string; }

/**
 * One small wrapper around fetch():
 *  - adds the JSON header and the login token
 *  - turns backend errors into a normal JS Error with a readable message
 */
export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {}
): Promise<T> {
  const res = await fetch(`${API_URL}/api${path}`, {
    method: options.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let message = "Something went wrong. Please try again.";
    try {
      const data = await res.json();
      // FastAPI sends {"detail": "text"} for our errors, or a list for validation errors
      message = typeof data.detail === "string" ? data.detail : "Please check the form and try again.";
    } catch { /* response had no JSON body */ }
    throw new Error(message);
  }
  return res.json();
}
