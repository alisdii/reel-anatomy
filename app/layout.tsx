import type { Metadata, Viewport } from "next";
import { Hedvig_Letters_Serif, Inter } from "next/font/google";
import "./globals.css";

// Warm serif headlines + Inter for everything else (see DESIGN.md)
const hedvig = Hedvig_Letters_Serif({ subsets: ["latin"], weight: "400", variable: "--ff-hedvig" });
const inter = Inter({ subsets: ["latin"], variable: "--ff-inter" });

export const metadata: Metadata = {
  metadataBase: new URL("https://reel-anatomy.vercel.app"),
  title: "Reel Anatomy",
  description: "Paste a reel. Get the script dissected into Hook, Body and CTA.",
  openGraph: { title: "Reel Anatomy", description: "Paste a reel. Get the script dissected into Hook, Body and CTA.", siteName: "Reel Anatomy", type: "website" },
  twitter: { card: "summary_large_image", title: "Reel Anatomy", description: "Paste a reel. Get the script dissected into Hook, Body and CTA." },
};

export const viewport: Viewport = { themeColor: "#f9fbf2" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${hedvig.variable} ${inter.variable}`}>
      <body>{children}</body>
    </html>
  );
}
