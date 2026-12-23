import { Team } from "@/types/tournament";

interface TeamBadgeProps {
  team?: Team;
  fallbackLabel?: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  xs: "h-6 w-6 text-[10px] rounded-md",
  sm: "h-8 w-8 text-[11px] rounded-lg",
  md: "h-11 w-11 text-sm rounded-xl",
  lg: "h-14 w-14 text-base rounded-2xl",
};

export function TeamBadge({
  team,
  fallbackLabel = "TBD",
  size = "md",
  className = "",
}: TeamBadgeProps) {
  if (!team) {
    return (
      <div
        className={`flex shrink-0 items-center justify-center border border-[#FAF7F0]/20 bg-[#102542]/70 font-display font-bold tracking-wider text-[#FAF7F0]/60 ${SIZE_MAP[size]} ${className}`}
        aria-label={fallbackLabel}
      >
        {fallbackLabel.slice(0, 3).toUpperCase()}
      </div>
    );
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center overflow-hidden font-display font-bold tracking-wider text-[#FAF7F0] shadow-md ${SIZE_MAP[size]} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${team.colors.primary} 0%, ${team.colors.secondary} 100%)`,
        border: `1.5px solid rgba(250, 247, 240, 0.25)`,
      }}
      title={team.name}
      aria-label={team.name}
    >
      <span
        className="pointer-events-none absolute inset-x-0 top-0 h-[3px] opacity-80"
        style={{ backgroundColor: team.colors.secondary }}
      />
      <span className="relative drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
        {team.shortName}
      </span>
    </div>
  );
}
