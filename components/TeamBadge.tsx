import Image from "next/image";
import { Team } from "@/types/tournament";

interface TeamBadgeProps {
  team?: Team;
  fallbackLabel?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
}

const SIZE_MAP = {
  xs: { box: "h-6 w-6", px: 24, rounded: "rounded-md", text: "text-[9px]" },
  sm: { box: "h-9 w-9", px: 36, rounded: "rounded-lg", text: "text-[11px]" },
  md: { box: "h-12 w-12", px: 48, rounded: "rounded-xl", text: "text-sm" },
  lg: { box: "h-16 w-16", px: 64, rounded: "rounded-2xl", text: "text-base" },
  xl: { box: "h-20 w-20", px: 80, rounded: "rounded-2xl", text: "text-lg" },
};

export function TeamBadge({
  team,
  fallbackLabel = "TBD",
  size = "md",
  className = "",
}: TeamBadgeProps) {
  const s = SIZE_MAP[size];

  if (!team) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-[#FAF7F0]/20 bg-[#102542]/70 font-display font-bold tracking-wider text-[#FAF7F0]/60 ${s.box} ${s.rounded} ${s.text} ${className}`}
        aria-label={fallbackLabel}
      >
        {fallbackLabel.slice(0, 3).toUpperCase()}
      </div>
    );
  }

  if (team.logo) {
    return (
      <div
        className={`relative shrink-0 ${s.box} ${className}`}
        title={team.name}
        aria-label={team.name}
      >
        <Image
          src={team.logo}
          alt={`${team.name} logo`}
          width={s.px}
          height={s.px}
          className="h-full w-full object-contain drop-shadow-[0_3px_8px_rgba(0,0,0,0.65)]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden font-display font-bold tracking-wider text-[#FAF7F0] shadow-md ${s.box} ${s.rounded} ${s.text} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${team.colors.primary} 0%, ${team.colors.secondary} 100%)`,
        border: `1.5px solid rgba(250, 247, 240, 0.25)`,
      }}
      title={team.name}
      aria-label={team.name}
    >
      <span className="relative drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
        {team.shortName}
      </span>
    </div>
  );
}
