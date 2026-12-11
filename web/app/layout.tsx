import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "./globals.css";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { speedInsightsEnabled } from "@/lib/analytics";
import { Analytics } from "@/components/layout/analytics";
import { GITHUB_URL } from "@/lib/utils";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://biodata-simulator.vercel.app";
const DESCRIPTION =
  "Open-source synthetic biosignals and patients: ECG, PPG, EEG, CGM, SpO2 and more, with FHIR R4 and HL7 v2 output. Deterministic, validated, and generated entirely in your browser. No real patient data.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Biodata Simulator: synthetic biosignals and patients", template: "%s · Biodata Simulator" },
  description: DESCRIPTION,
  keywords: ["synthetic health data", "ECG simulator", "biosignals", "FHIR", "HL7", "synthetic patients", "healthcare AI"],
  openGraph: { title: "Biodata Simulator", description: DESCRIPTION, type: "website", siteName: "Biodata Simulator" },
  twitter: { card: "summary_large_image", title: "Biodata Simulator", description: DESCRIPTION },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f9fb" }, { media: "(prefers-color-scheme: dark)", color: "#0a1117" }],
};

// Apply a stored dark preference before first paint to avoid a flash. Light is the default.
const themeInit = `try{if(localStorage.getItem("theme")==="dark")document.documentElement.dataset.theme="dark"}catch(e){}`;

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Biodata Simulator",
  applicationCategory: "HealthApplication",
  operatingSystem: "Web, Node.js",
  description: DESCRIPTION,
  license: "https://www.gnu.org/licenses/agpl-3.0.html",
  codeRepository: GITHUB_URL,
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-fg">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
        <Analytics enabled={speedInsightsEnabled()} />
      </body>
    </html>
  );
}
