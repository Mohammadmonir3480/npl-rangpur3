"use client";

import { useEffect, useState } from "react";
import { CalendarClock, Radio } from "lucide-react";
import type { MatchStatus } from "@/types/tournament";

interface CountdownTimerProps {
  targetIso?: string;
  date?: string;
  time?: string;
  status?: MatchStatus;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  state: "counting" | "past" | "tba";
}

/**
 * Parse match start time strictly in Bangladesh Standard Time (UTC+06:00).
 */
export function resolveTargetTimestampMs(
  targetIso?: string,
  date?: string,
  time?: string
): number | null {
  if (targetIso && targetIso.trim() && targetIso !== "TBA") {
    const ms = new Date(targetIso).getTime();
    if (Number.isFinite(ms)) return ms;
  }

  if (!date || date === "TBA") return null;
  const cleanDate = date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return null;

  const cleanTime =
    time && time !== "TBA" && /^\d{1,2}:\d{2}$/.test(time.trim())
      ? time.trim().padStart(5, "0")
      : "15:30";

  const bstIso = `${cleanDate}T${cleanTime}:00+06:00`;
  const ms = new Date(bstIso).getTime();
  return Number.isFinite(ms) ? ms : null;
}

function getTimeParts(
  targetIso?: string,
  date?: string,
  time?: string
): TimeParts {
  const targetMs = resolveTargetTimestampMs(targetIso, date, time);
  if (targetMs === null) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, state: "tba" };
  }

  const diff = targetMs - Date.now();
  if (!Number.isFinite(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, state: "past" };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, state: "counting" };
}

export function CountdownTimer({
  targetIso,
  date,
  time,
  status = "upcoming",
}: CountdownTimerProps) {
  const [parts, setParts] = useState<TimeParts | null>(null);

  useEffect(() => {
    if (status === "live") return;
    const tick = () => setParts(getTimeParts(targetIso, date, time));
    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [targetIso, date, time, status]);

  if (status === "live") {
    return (
      <div
        className="mx-auto inline-flex items-center gap-2.5 rounded-xl border border-[#C81D25] bg-[#C81D25]/30 px-5 py-2.5 text-sm font-bold text-[#FAF7F0] shadow-[0_0_24px_rgba(200,29,37,0.45)]"
        role="status"
      >
        <span className="relative flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#FF4D57] opacity-80" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-[#C81D25]" />
        </span>
        <span className="font-display uppercase tracking-[0.14em]">
          LIVE NOW
        </span>
      </div>
    );
  }

  const targetMsCheck = resolveTargetTimestampMs(targetIso, date, time);
  if (targetMsCheck === null || parts?.state === "tba") {
    return (
      <div
        className="mx-auto inline-flex items-center gap-2 rounded-xl border border-[#D4A017]/35 bg-[#081426]/85 px-4 py-2.5 text-xs font-semibold text-[#FAF7F0]/85"
        role="status"
      >
        <CalendarClock className="h-4 w-4 text-[#D4A017]" />
        <span className="font-display uppercase tracking-[0.12em]">
          Schedule TBA
        </span>
      </div>
    );
  }

  if (!parts) {
    return (
      <div
        className="mx-auto inline-flex items-center gap-2 rounded-xl border border-[#D4A017]/25 bg-[#081426]/80 px-4 py-2.5 text-xs text-[#FAF7F0]/75"
        aria-label="Synchronizing Bangladesh Standard Time countdown"
      >
        <CalendarClock className="h-4 w-4 text-[#D4A017]" />
        <span className="font-display uppercase tracking-[0.1em]">
          Syncing BST Countdown…
        </span>
      </div>
    );
  }

  if (parts.state === "past") {
    return (
      <div className="mx-auto inline-flex items-center gap-2 rounded-xl border border-[#C81D25]/60 bg-[#C81D25]/20 px-4 py-2.5 text-sm font-semibold text-[#FAF7F0]">
        <Radio className="h-4 w-4 text-[#F2C14E]" />
        <span className="font-display uppercase tracking-[0.08em]">
          Match Time Reached — Check Live Updates
        </span>
      </div>
    );
  }

  const units = [
    { label: "DAYS", value: parts.days },
    { label: "HRS", value: parts.hours },
    { label: "MIN", value: parts.minutes },
    { label: "SEC", value: parts.seconds },
  ];

  return (
    <div
      className="grid grid-cols-4 gap-2 sm:gap-3"
      role="timer"
      aria-live="off"
      aria-label={`Countdown: ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds`}
    >
      {units.map((u) => (
        <div
          key={u.label}
          className="flex flex-col items-center rounded-xl border border-[#D4A017]/30 bg-[#081426]/85 px-2 py-2.5 shadow-inner sm:py-3"
        >
          <span className="font-display text-2xl font-bold leading-none tabular-nums text-[#FAF7F0] sm:text-3xl">
            {String(u.value).padStart(2, "0")}
          </span>
          <span className="mt-1 text-[10px] font-semibold tracking-[0.14em] text-[#D4A017]">
            {u.label}
          </span>
        </div>
      ))}
    </div>
  );
}
