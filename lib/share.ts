import type { Match, StandingRow, TournamentData } from "@/types/tournament";
import { getTeamById } from "./seasons";
import { padMatchNumber } from "./format";

export function buildStandingsShareText(
  data: TournamentData,
  standings: StandingRow[]
): string {
  const header = `🏆 ${data.league.name} (${data.season.label})\n📍 ${data.league.venue} • ${data.league.tagline}\n━━━━━━━━━━━━━━━━━━`;
  const lines = standings.map((r) => {
    const q = r.qualified ? " (Q)" : "";
    return `${r.rank}. ${r.team.name}${q}\n   P:${r.played}  W:${r.won}  L:${r.lost}  Pts:${r.points}  NRR:${r.nrrFormatted}`;
  });
  return `${header}\n${lines.join("\n")}\n━━━━━━━━━━━━━━━━━━\nTop ${data.season.topQualifiers} advance to Playoffs • All-out = ${data.season.oversPerInnings}.0 ov NRR rule.`;
}

export function buildMatchShareText(data: TournamentData, match: Match): string {
  const t1 = getTeamById(data, match.team1Id);
  const t2 = getTeamById(data, match.team2Id);
  const inn1 = match.innings?.find((i) => i.teamId === t1?.id);
  const inn2 = match.innings?.find((i) => i.teamId === t2?.id);

  const lines = [
    `🏏 NPL ${data.season.label} — Match ${padMatchNumber(match.matchNumber)} (${match.leg})`,
    `${t1?.name ?? match.team1Label ?? "TBD"} vs ${t2?.name ?? match.team2Label ?? "TBD"}`,
  ];

  if (match.status === "completed") {
    if (inn1) lines.push(`• ${t1?.shortName}: ${inn1.runs}/${inn1.wickets} (${inn1.overs} ov)`);
    if (inn2) lines.push(`• ${t2?.shortName}: ${inn2.runs}/${inn2.wickets} (${inn2.overs} ov)`);
    if (match.resultSummary) lines.push(`✅ ${match.resultSummary}`);
    if (match.motm) {
      lines.push(`🏅 Man of the Match: ${match.motm.player} (${match.motm.performance})`);
    }
  } else {
    lines.push(`📅 ${match.date} • ${match.time} • ${match.venue}`);
    if (match.highlightTag) lines.push(`🔥 ${match.highlightTag}`);
  }

  return lines.join("\n");
}

export async function shareOrCopyText(
  title: string,
  text: string
): Promise<"shared" | "copied" | "failed"> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title, text });
      return "shared";
    } catch {
      // User dismissed or share unavailable — fallback to clipboard
    }
  }

  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      // Fallback textarea copy below
    }
  }

  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok ? "copied" : "failed";
  } catch {
    return "failed";
  }
}
