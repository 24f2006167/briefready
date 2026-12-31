import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Figtree } from "next/font/google";
import "./globals.css";

const body = Figtree({ variable: "--font-body", subsets: ["latin"] });
const display = Barlow_Condensed({ variable: "--font-display", subsets: ["latin"], weight: ["700", "800"] });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const title = "BriefReady: know what to ask before you give a price";
const description = "Paste a client's vague message. Get back a clear brief and the right questions to send. For freelancers and small teams who build websites and apps.";

export const metadata: Metadata = {
  metadataBase: new URL(site ? `https://${site}` : "http://localhost:3000"),
  title: { default: title, template: "%s | BriefReady" },
  description,
  openGraph: { title, description, siteName: "BriefReady", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#2a1147" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} antialiased`}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
