import type { Config } from "tailwindcss";

// Design tokens: one place to change the look of the whole app.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#16202A",        // main text
        muted: "#5D6B7A",      // secondary text
        paper: "#EDF0F3",      // page background
        line: "#D5DBE2",       // borders
        accent: "#2B4FD8",     // buttons, links, focus
        "accent-soft": "#E4E9FB",
        ok: "#1F8A5B",         // online / success
        warn: "#B4541A",       // waiting / warnings
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
