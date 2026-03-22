import type { Metadata } from "next";
import { Inter, Syne } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";
import InteractiveBackground from "@/components/special/InteractiveBackground";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
});

const syne = Syne({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "TimeAudit — AI-Powered Time Intelligence",
  description: "Log your day in plain English. AI classifies, tracks, and coaches you to use time better. Track productivity, set goals, and get personalized insights.",
  keywords: ["time tracking", "productivity", "AI", "time management", "goals", "deep work", "time audit", "productivity coach"],
  authors: [{ name: "TimeAudit" }],
  openGraph: {
    type: "website",
    title: "TimeAudit — AI-Powered Time Intelligence",
    description: "Log your day in plain English. AI classifies, tracks, and coaches you to spend time on what truly matters.",
    siteName: "TimeAudit",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://timeaudit.app",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "TimeAudit — AI-Powered Time Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "TimeAudit — AI-Powered Time Intelligence",
    description: "Log your day in plain English. AI classifies, tracks, and coaches you to spend time on what truly matters.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body suppressHydrationWarning className={`${inter.variable} ${syne.variable} font-sans antialiased bg-background text-foreground`}>
        <InteractiveBackground />
        <div className="relative z-10 flex min-h-screen flex-col">
          {children}
        </div>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: "var(--surface-1)",
              border: "1px solid var(--border)",
              color: "var(--foreground)",
            },
          }}
        />
      </body>
    </html>
  );
}
