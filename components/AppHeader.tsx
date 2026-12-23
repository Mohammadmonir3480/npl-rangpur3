"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown, Info, SlidersHorizontal, X } from "lucide-react";
import { useSeason } from "./SeasonProvider";

export function AppHeader() {
  const pathname = usePathname();
  const {
    seasonId,
    setSeasonId,
    seasons,
    lang,
    t,
    toggleLang,
    hasCustomEdits,
    upcomingSeasonNotice,
    dismissNotice,
  } = useSeason();

  const navLinks = [
    { href: "/", label: t.nav.home, match: (p: string) => p === "/" },
    { href: "/live", label: "Live", match: (p: string) => p.startsWith("/live") },
    { href: "/players", label: "Players", match: (p: string) => p.startsWith("/players") },
    {
      href: "/tournament",
      label: "Tournament",
      match: (p: string) =>
        p.startsWith("/tournament") ||
        p.startsWith("/matches") ||
        p.startsWith("/table") ||
        p.startsWith("/stats") ||
        p.startsWith("/teams") ||
        p.startsWith("/archive"),
    },
  ];

  const isAdminActive = pathname.startsWith("/admin");

  return (
    <header className="glass-header sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
      <div className="h-[2px] w-full broadcast-gold-rule" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3.5 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2 sm:gap-3"
          id="header-brand-link"
        >
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D4A017]/50 bg-[#0B1B32] p-0.5 shadow-md transition-transform group-hover:scale-105 sm:h-11 sm:w-11">
            <Image
              src="/images/npl-trophy.png"
              alt="NPL Championship Trophy"
              width={40}
              height={40}
              className="h-full w-full object-contain drop-shadow-[0_2px_6px_rgba(212,160,23,0.45)]"
              priority
            />
          </div>
          <div className="min-w-0">
            <h1
              className={`truncate font-bold uppercase tracking-[0.05em] text-[#FAF7F0] ${
                lang === "bn"
                  ? "font-bn text-[15px] sm:text-lg"
                  : "font-display text-[15px] sm:text-xl"
              }`}
            >
              {t.appName}
            </h1>
            <p
              className={`truncate text-[10px] font-medium tracking-wide text-[#D4A017] sm:text-xs ${
                lang === "bn" ? "font-bn" : ""
              }`}
            >
              {t.subtitle}
            </p>
          </div>
        </Link>

        {/* Desktop navigation — 5 Core Dashboards (4 links + Admin button right) */}
        <nav
          className="hidden items-center gap-1 lg:flex"
          aria-label="Primary navigation"
        >
          {navLinks.map((item) => {
            const isActive = item.match(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                id={`desktop-nav-${item.href === "/" ? "home" : item.href.slice(1)}`}
                className={`relative rounded-lg px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.07em] transition-colors ${
                  lang === "bn" ? "font-bn text-[13px] tracking-normal" : ""
                } ${
                  isActive
                    ? "bg-[#D4A017]/15 text-[#F2C14E]"
                    : "text-[#FAF7F0]/75 hover:bg-[#FAF7F0]/5 hover:text-[#FAF7F0]"
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-[#D4A017]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls: Language Toggle + Live Scorer Link + Season Switcher */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            id="lang-toggle-button"
            onClick={toggleLang}
            className="cursor-pointer rounded-lg border border-[#FAF7F0]/18 bg-[#081426]/90 px-2 py-1.5 font-display text-[11px] font-bold tracking-wider text-[#FAF7F0]/90 transition-colors hover:border-[#D4A017]/60 hover:text-[#F2C14E] sm:px-2.5"
            title="Switch Language (English / বাংলা)"
            aria-label="Switch Language"
          >
            {lang === "en" ? "বাংলা" : "EN"}
          </button>

          <Link
            href="/admin"
            id="header-admin-link"
            className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition-colors sm:px-2.5 ${
              isAdminActive
                ? "border-[#D4A017] bg-[#D4A017] text-[#081426]"
                : "border-[#D4A017]/40 bg-[#D4A017]/12 text-[#F2C14E] hover:bg-[#D4A017]/25"
            }`}
            title={t.nav.admin}
            aria-label={t.nav.admin}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.nav.admin}</span>
            {hasCustomEdits && (
              <span
                className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border border-[#081426] bg-[#4ADE80]"
                title="Custom live updates saved locally"
              />
            )}
          </Link>

          <div className="relative hidden sm:block">
            <label htmlFor="season-switcher" className="sr-only">
              Select tournament season
            </label>
            <select
              id="season-switcher"
              value={seasonId}
              onChange={(e) => setSeasonId(e.target.value)}
              className="cursor-pointer appearance-none rounded-lg border border-[#D4A017]/40 bg-[#081426]/95 py-1.5 pl-2.5 pr-7 font-display text-xs font-semibold uppercase tracking-wider text-[#FAF7F0] shadow-inner transition-colors hover:border-[#D4A017] focus:border-[#F2C14E] focus:outline-none"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#081426] text-[#FAF7F0]">
                  {s.label.replace(" — Upcoming", " (Soon)")}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#D4A017]"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Compact mobile season bar when on mobile */}
      <div className="flex items-center justify-between border-t border-[#FAF7F0]/8 bg-[#081426]/70 px-3.5 py-1.5 sm:hidden">
        <span className="font-bn text-[11px] font-semibold text-[#FAF7F0]/70">
          {lang === "en" ? "নারিশ প্রিমিয়ার লিগ" : "Nourish Premier League"}
        </span>
        <div className="relative">
          <label htmlFor="season-switcher-mobile" className="sr-only">
            Select tournament season
          </label>
          <select
            id="season-switcher-mobile"
            value={seasonId}
            onChange={(e) => setSeasonId(e.target.value)}
            className="cursor-pointer appearance-none rounded border border-[#D4A017]/35 bg-[#102542]/80 py-0.5 pl-2 pr-6 font-display text-[11px] font-semibold uppercase tracking-wider text-[#F2C14E] focus:outline-none"
          >
            {seasons.map((s) => (
              <option key={s.id} value={s.id} className="bg-[#081426] text-[#FAF7F0]">
                {s.label.replace(" — Upcoming", " (Soon)")}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-1.5 top-1/2 h-3 w-3 -translate-y-1/2 text-[#D4A017]"
            aria-hidden="true"
          />
        </div>
      </div>

      {upcomingSeasonNotice && (
        <div className="border-t border-[#D4A017]/25 bg-[#081426]/95">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-2 text-xs text-[#FAF7F0]/90 sm:px-6">
            <div className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 shrink-0 text-[#D4A017]" />
              <span>{upcomingSeasonNotice}</span>
            </div>
            <button
              type="button"
              onClick={dismissNotice}
              className="rounded p-0.5 text-[#FAF7F0]/60 transition-colors hover:text-[#FAF7F0]"
              aria-label="Dismiss season notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
