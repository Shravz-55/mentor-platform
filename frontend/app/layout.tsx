import type { Metadata } from "next";
import { IBM_Plex_Sans, IBM_Plex_Mono } from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import "./globals.css";

// Fonts are loaded by Next and exposed as CSS variables used in tailwind.config.ts
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "Pairdesk - 1-on-1 mentoring",
  description: "Code, chat and talk with your mentor or student in one room.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        {/* AuthProvider makes the logged-in user available on every page */}
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
