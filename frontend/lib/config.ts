// Backend address. NEXT_PUBLIC_ variables are readable in the browser.
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

// WebSocket URL is the same host, but ws:// (or wss:// when the API is https://)
export const WS_URL = API_URL.replace(/^http/, "ws");
