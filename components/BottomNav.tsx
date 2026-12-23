"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CalendarDays, Home, Trophy, Users } from "lucide-react";
import { useSeason } from "./SeasonProvider";

export function BottomNav() {
  const pathname = usePathname();
  const { lang, t } = useSeason();

  const tabs = [
    { href: "/", id: "home", label: t.nav.home, icon: Home },
    { href: "/matches", id: "matches", label: t.nav.matches, icon: CalendarDays },
    { href: "/table", id: "table", label: t.nav.table, icon: Trophy },
    { href: "/stats", id: "stats", label: t.nav.stats, icon: BarChart3 },
    { href: "/teams", id: "teams", label: t.nav.teams, icon: Users },
  ];

  return (
    <nav
      className="glass-nav fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5 px-1">
        {tabs.map((tab) => {
          const isActive =
            tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              id={`mobile-tab-${tab.id}`}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 font-semibold transition-colors ${
                isActive
                  ? "text-[#F2C14E]"
                  : "text-[#FAF7F0]/60 hover:text-[#FAF7F0]"
              }`}
            >
              {isActive && (
                <span className="absolute top-0 h-[2.5px] w-8 rounded-full bg-[#D4A017]" />
              )}
              <Icon
                className={`h-4.5 w-4.5 transition-transform ${
                  isActive ? "scale-105 text-[#D4A017]" : ""
                }`}
                strokeWidth={isActive ? 2.4 : 1.9}
              />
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
