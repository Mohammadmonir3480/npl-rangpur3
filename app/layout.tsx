import type { Metadata, Viewport } from "next";
import Image from "next/image";
import { Hind_Siliguri, Montserrat, Oswald } from "next/font/google";
import "./globals.css";
import { SeasonProvider } from "@/components/SeasonProvider";
import { AppHeader } from "@/components/AppHeader";
import { BottomNav } from "@/components/BottomNav";
import { OfflineBanner } from "@/components/OfflineBanner";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-oswald",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nourish Premier League (NPL) — Rangpur-3",
  description:
    "Official multi-season cricket tournament hub for Nourish Premier League (NPL) — Rangpur-3. Season 4 (2026) fixtures, live countdown, auto points table, scorecards, and squads.",
  applicationName: "NPL Rangpur-3",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NPL Rangpur-3",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#102542",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${oswald.variable} ${hindSiliguri.variable}`}
    >
      <body className="font-sans antialiased text-[#FAF7F0] selection:bg-[#D4A017]/30 selection:text-[#FAF7F0]">
        <SeasonProvider>
          <div className="flex min-h-screen flex-col">
            <AppHeader />
            <OfflineBanner />
            <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-24 pt-5 sm:px-6 lg:pb-12 lg:pt-7">
              {children}
            </main>
            <footer className="hidden border-t border-[#FAF7F0]/10 bg-[#081426]/85 py-5 lg:block">
              <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 text-xs text-[#FAF7F0]/60">
                <div className="flex items-center gap-3.5">
                  <Image
                    src="/images/nourish-logo.png"
                    alt="Nourish — People Place Planet"
                    width={120}
                    height={34}
                    className="h-7 w-auto object-contain opacity-95"
                  />
                  <span className="h-5 w-px bg-[#FAF7F0]/15" />
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold uppercase tracking-wider text-[#D4A017]">
                      NPL Season 4 (2026)
                    </span>
                    <span>•</span>
                    <span className="font-bn">নারিশ প্রিমিয়ার লিগ</span>
                  </div>
                </div>
                <div>
                  Nourish Poultry &amp; Hatchery Ltd. Rangpur-3 • More than a game... it&apos;s a celebration!
                </div>
              </div>
            </footer>
            <BottomNav />
          </div>
          <ServiceWorkerRegister />
        </SeasonProvider>
      </body>
    </html>
  );
}
