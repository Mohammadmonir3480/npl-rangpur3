"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Radio, SlidersHorizontal, Trophy, Users } from "lucide-react";
import { useSeason } from "./SeasonProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { lang, t, activeLiveMatch } = useSeason();

  const tabs = [
    {
      href: "/",
      id: "home",
      label: t.nav.home,
      icon: Home,
      isActive: (p: string) => p === "/",
    },
    {
      href: "/live",
      id: "live",
      label: "Live",
      icon: Radio,
      isActive: (p: string) => p.startsWith("/live"),
      pulse: Boolean(activeLiveMatch),
    },
    {
      href: "/players",
      id: "players",
      label: "Players",
      icon: Users,
      isActive: (p: string) => p.startsWith("/players"),
    },
    {
      href: "/tournament",
      id: "tournament",
      label: "League",
      icon: Trophy,
      isActive: (p: string) =>
        p.startsWith("/tournament") ||
        p.startsWith("/matches") ||
        p.startsWith("/table") ||
        p.startsWith("/stats") ||
        p.startsWith("/teams") ||
        p.startsWith("/archive"),
    },
    {
      href: "/admin",
      id: "admin",
      label: t.nav.admin,
      icon: SlidersHorizontal,
      isActive: (p: string) => p.startsWith("/admin"),
    },
  ];

  return (
    <nav
      className="glass-nav fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5 px-1">
        {tabs.map((tab) => {
          const active = tab.isActive(pathname);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              id={`mobile-tab-${tab.id}`}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 font-semibold transition-colors ${
                active
                  ? "text-[#F2C14E]"
                  : "text-[#FAF7F0]/60 hover:text-[#FAF7F0]"
              }`}
            >
              {active && (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-full bg-[#D4A017]" />
              )}
              <span className="relative">
                <Icon
                  className={`h-4.5 w-4.5 transition-transform ${
                    active ? "scale-105 text-[#D4A017]" : ""
                  }`}
                  strokeWidth={active ? 2.4 : 1.9}
                />
                {tab.pulse && (
                  <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#C81D25] ring-2 ring-[#081426]" />
                )}
              </span>
              <span
                className={`truncate ${
                  lang === "bn"
                    ? "font-bn text-[10px]"
                    : "font-display text-[10px] uppercase tracking-[0.06em]"
                }`}
              >
                {tab.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
