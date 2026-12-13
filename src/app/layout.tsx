import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/providers";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://prashantjagtap2909.github.io/openlatex"),
  title: { default: "OpenLaTeX - Free Open-Source LaTeX Editor", template: "%s · OpenLaTeX" },
  description:
    "OpenLaTeX is a free, open-source, frontend-only LaTeX editor. Write, compile and download PDFs entirely in your browser - no account, no server, no uploads.",
  applicationName: "OpenLaTeX",
  authors: [{ name: "OpenLaTeX contributors" }],
  keywords: ["latex editor", "open source", "overleaf alternative", "latex online", "tex editor"],
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg", apple: "/favicon.svg" },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "OpenLaTeX - Free Open-Source LaTeX Editor",
    description: "Write and compile LaTeX entirely in your browser. No account, no uploads, MIT licensed.",
    type: "website",
    siteName: "OpenLaTeX",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen w-full bg-background font-sans text-foreground antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
