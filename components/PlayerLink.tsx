"use client";

import Link from "next/link";
import { useSeason } from "./SeasonProvider";
import { findPlayerIdInTeam, resolvePlayerName } from "@/lib/playerRegistry";

interface PlayerLinkProps {
  playerId?: string;
  teamId?: string;
  fallbackName?: string;
  className?: string;
  gradient?: boolean;
  children?: React.ReactNode;
  onClick?: (e: React.MouseEvent) => void;
}

export function PlayerLink({
  playerId,
  teamId,
  fallbackName,
  className = "",
  gradient = false,
  children,
  onClick,
}: PlayerLinkProps) {
  const { data } = useSeason();
  const players = data.players ?? [];

  const resolvedId =
    playerId ??
    (teamId && fallbackName
      ? findPlayerIdInTeam(players, teamId, fallbackName)
      : undefined);

  const label =
    children ?? resolvePlayerName(players, resolvedId, fallbackName ?? "Player");

  const gradClass = gradient
    ? "bg-gradient-to-r from-[#FFD700] via-[#FF7A00] to-[#00E5FF] bg-clip-text font-extrabold text-transparent drop-shadow-[0_1px_6px_rgba(255,180,0,0.28)]"
    : "";

  if (!resolvedId) {
    return <span className={`${gradClass} ${className}`}>{label}</span>;
  }

  return (
    <Link
      href={`/players/${resolvedId}`}
      onClick={(e) => {
        e.stopPropagation();
        if (onClick) onClick(e);
      }}
      className={`transition-opacity hover:opacity-80 hover:underline decoration-[#D4A017]/60 underline-offset-2 ${gradClass} ${className}`}
      title={`View career profile`}
    >
      {label}
    </Link>
  );
}
