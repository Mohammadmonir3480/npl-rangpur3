"use client";

import { useEffect, useState } from "react";
import { Radio } from "lucide-react";

interface CountdownTimerProps {
  targetIso: string;
}

interface TimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}

function getTimeParts(targetIso: string): TimeParts {
  const targetMs = new Date(targetIso).getTime();
  const nowMs = Date.now();
  const diff = targetMs - nowMs;

  if (Number.isNaN(targetMs) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isPast: true };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isPast: false };
}

export function CountdownTimer({ targetIso }: CountdownTimerProps) {
  const [parts, setParts] = useState<TimeParts | null>(null);

  useEffect(() => {
    const tick = () => setParts(getTimeParts(targetIso));
    const initTimer = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(initTimer);
      window.clearInterval(interval);
    };
  }, [targetIso]);

  if (!parts) {
    return (
      <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Countdown loading">
        {["DAYS", "HRS", "MIN", "SEC"].map((label) => (
          <div
            key={label}
            className="flex flex-col items-center rounded-xl border border-[#FAF7F0]/12 bg-[#081426]/80 px-2 py-2.5 sm:py-3"
          >
            <span className="font-display text-2xl font-bold tabular-nums text-[#FAF7F0]/40 sm:text-3xl">
              --
            </span>
            <span className="mt-0.5 text-[10px] font-semibold tracking-[0.14em] text-[#D4A017]/80">
              {label}
            </span>
          </div>
        ))}
      </div>
    );
  }

  if (parts.isPast) {
    return (
      <div className="inline-flex items-center gap-2 rounded-xl border border-[#C81D25]/60 bg-[#C81D25]/20 px-4 py-2.5 text-sm font-semibold text-[#FAF7F0]">
        <Radio className="h-4 w-4 text-[#F2C14E]" />
        <span className="font-display uppercase tracking-[0.08em]">
          Match Day — Check Live Ground Updates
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
