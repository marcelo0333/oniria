import type { Metadata, Viewport } from "next";
import { Albert_Sans, Young_Serif } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import SoftNavigation from "@/components/motion/SoftNavigation";
import { SITE_DESCRIPTION, SITE_NAME } from "@/lib/constants";

const bodyFont = Albert_Sans({ variable: "--font-body", subsets: ["latin"] });
const displayFont = Young_Serif({ variable: "--font-serif", subsets: ["latin"], weight: "400" });

const appUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: { default: `${SITE_NAME} — Sonhos, astros e destino`, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: ["interpretação de sonhos", "mapa astral", "horóscopo do dia", "tarot", "numerologia", "significado dos sonhos", "compatibilidade de signos"],
  openGraph: { type: "website", locale: "pt_BR", siteName: SITE_NAME, title: `${SITE_NAME} — Sonhos, astros e destino`, description: SITE_DESCRIPTION },
  twitter: { card: "summary_large_image", title: `${SITE_NAME} — Sonhos, astros e destino`, description: SITE_DESCRIPTION },
  alternates: { canonical: "/" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#151a36", colorScheme: "dark" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-scroll-behavior: ao trocar de página o Next vai direto ao topo, sem rolar a página nova inteira
    <html lang="pt-BR" data-scroll-behavior="smooth">
      <body className={`${bodyFont.variable} ${displayFont.variable} antialiased`}>
        <Suspense><SoftNavigation /></Suspense>
        {children}
      </body>
    </html>
  );
}
