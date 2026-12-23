"use client";

import { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Award, Crown, Flame, Hand, Target, Trophy, Zap } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { TeamBadge } from "@/components/TeamBadge";
import { PlayerLink } from "@/components/PlayerLink";
import { computeAdvancedStats } from "@/lib/statsEngine";
import { getTeamById } from "@/lib/seasons";
import { formatMatchDateShort, padMatchNumber } from "@/lib/format";

export default function DigitalAwardsPage() {
  const { data } = useSeason();
  const bundle = useMemo(() => computeAdvancedStats(data, false), [data]);
  const { awards } = bundle;

  const finalMatch = data.matches.find(
    (m) => m.stage === "final" && m.status === "completed"
  );
  const championId = data.season.championTeamId ?? finalMatch?.winnerId;
  const runnerUpId =
    data.season.runnerUpTeamId ??
    (finalMatch && finalMatch.winnerId
      ? finalMatch.team1Id === finalMatch.winnerId
        ? finalMatch.team2Id
        : finalMatch.team1Id
      : undefined);

  const champion = getTeamById(data, championId);
  const runnerUp = getTeamById(data, runnerUpId);

  const motmArchive = useMemo(
    () =>
      [...data.matches]
        .filter((m) => m.status === "completed" && m.motm)
        .sort((a, b) => a.matchNumber - b.matchNumber),
    [data.matches]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/tournament"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Tournament Dashboard
        </Link>
        <Link
          href="/archive"
          className="rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/12 px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-[#F2C14E]"
        >
          Season Archive
        </Link>
      </div>

      {/* Hero Trophy Pedestal */}
      <section className="glass-card-elevated relative overflow-hidden rounded-3xl p-6 text-center sm:p-8">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-56 opacity-40 blur-3xl"
          style={{
            background: "radial-gradient(circle at 50% 25%, #D4A017 0%, transparent 70%)",
          }}
        />
        <div className="relative space-y-4">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#D4A017]">
            {data.season.label} • Digital Trophy Gallery
          </p>
          <div className="relative mx-auto h-44 w-36 sm:h-52 sm:w-44">
            <Image
              src="/images/npl-trophy.png"
              alt="NPL Championship Trophy"
              width={200}
              height={265}
              className="h-full w-full object-contain drop-shadow-[0_14px_30px_rgba(212,160,23,0.45)]"
            />
          </div>
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-4xl">
            Hall of Champions &amp; Awards
          </h2>

          <div className="mx-auto grid max-w-2xl gap-3 pt-2 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#D4A017]/55 bg-[#D4A017]/12 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#F2C14E]">
                <Crown className="h-3.5 w-3.5" /> Season Champion
              </p>
              {champion ? (
                <div className="mt-2 flex items-center justify-center gap-2.5">
                  <TeamBadge team={champion} size="md" />
                  <p className="font-display text-lg font-bold text-[#FAF7F0]">
                    {champion.name}
                  </p>
                </div>
              ) : (
                <p className="mt-2 font-display text-sm font-bold text-[#FAF7F0]/75">
                  To Be Crowned — Grand Final (Match 16)
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#FAF7F0]/18 bg-[#081426]/75 p-4">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#FAF7F0]/65">
                <Trophy className="h-3.5 w-3.5 text-[#D4A017]" /> Runner-Up
              </p>
              {runnerUp ? (
                <div className="mt-2 flex items-center justify-center gap-2.5">
                  <TeamBadge team={runnerUp} size="md" />
                  <p className="font-display text-lg font-bold text-[#FAF7F0]">
                    {runnerUp.name}
                  </p>
                </div>
              ) : (
                <p className="mt-2 font-display text-sm font-bold text-[#FAF7F0]/60">
                  Decided in Grand Final
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5 Individual Major Awards */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Major Season Awards">
        {awards.playerOfTournament && (
          <div className="glass-card-elevated rounded-2xl border-[#D4A017]/60 p-5 sm:col-span-2 lg:col-span-1">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#F2C14E]">
              <Trophy className="h-4 w-4" /> Player of the Tournament
            </p>
            <div className="mt-3 flex items-center gap-3">
              <TeamBadge team={awards.playerOfTournament.team} size="md" />
              <div>
                <p className="font-display text-xl">
                  <PlayerLink
                    playerId={awards.playerOfTournament.playerId}
                    teamId={awards.playerOfTournament.team.id}
                    fallbackName={awards.playerOfTournament.name}
                    gradient
                  />
                </p>
                <p className="text-xs font-semibold text-[#F2C14E]">
                  {awards.playerOfTournament.totalMvpPts} MVP Pts • {awards.playerOfTournament.team.name}
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.orangeCap && (
          <div className="glass-card rounded-2xl border-[#F57C00]/50 p-5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FFB74D]">
              <Flame className="h-4 w-4" /> Orange Cap — Most Runs
            </p>
            <div className="mt-3 flex items-center gap-3">
              <TeamBadge team={awards.orangeCap.team} size="md" />
              <div>
                <p className="font-display text-xl font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.orangeCap.playerId}
                    teamId={awards.orangeCap.team.id}
                    fallbackName={awards.orangeCap.name}
                  />
                </p>
                <p className="text-xs font-semibold text-[#FFB74D]">
                  {awards.orangeCap.runs} Runs • {awards.orangeCap.team.name}
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.purpleCap && (
          <div className="glass-card rounded-2xl border-[#4ADE80]/45 p-5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#4ADE80]">
              <Target className="h-4 w-4" /> Purple Cap — Most Wickets
            </p>
            <div className="mt-3 flex items-center gap-3">
              <TeamBadge team={awards.purpleCap.team} size="md" />
              <div>
                <p className="font-display text-xl font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.purpleCap.playerId}
                    teamId={awards.purpleCap.team.id}
                    fallbackName={awards.purpleCap.name}
                  />
                </p>
                <p className="text-xs font-semibold text-[#4ADE80]">
                  {awards.purpleCap.wickets} Wickets • {awards.purpleCap.team.name}
                </p>
              </div>
            </div>
          </div>
        )}

        {awards.bestAllRounder && (
          <div className="glass-card rounded-2xl border-[#38BDF8]/40 p-5">
            <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#38BDF8]">
              <Zap className="h-4 w-4" /> Best All-Rounder
            </p>
            <div className="mt-3 flex items-center gap-3">
              <TeamBadge team={awards.bestAllRounder.team} size="md" />
              <div>
                <p className="font-display text-xl font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.bestAllRounder.playerId}
                    teamId={awards.bestAllRounder.team.id}
                    fallbackName={awards.bestAllRounder.name}
                  />
                </p>
                <p className="text-xs font-semibold text-[#38BDF8]">
                  {awards.bestAllRounder.runs}R • {awards.bestAllRounder.wickets}W
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="glass-card rounded-2xl border-[#FAF7F0]/18 p-5">
          <p className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            <Hand className="h-4 w-4" /> Best Fielder
          </p>
          {awards.bestFielder ? (
            <div className="mt-3 flex items-center gap-3">
              <TeamBadge team={awards.bestFielder.team} size="md" />
              <div>
                <p className="font-display text-xl font-bold text-[#FAF7F0]">
                  <PlayerLink
                    playerId={awards.bestFielder.playerId}
                    teamId={awards.bestFielder.team.id}
                    fallbackName={awards.bestFielder.name}
                  />
                </p>
                <p className="text-xs font-semibold text-[#D4A017]">
                  {awards.bestFielder.totalDismissals} Dismissals
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-3 text-xs text-[#FAF7F0]/60">
              Awarded live once catches/run-outs/stumpings are logged in Pro Live Scorer.
            </p>
          )}
        </div>
      </section>

      {/* Match-by-Match Man of the Match Archive */}
      <section className="glass-card overflow-hidden rounded-2xl">
        <div className="border-b border-[#FAF7F0]/10 bg-[#081426]/65 px-4 py-3 sm:px-5">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-[0.1em] text-[#FAF7F0]">
            <Award className="h-4 w-4 text-[#D4A017]" />
            Match-by-Match Man of the Match Archive ({motmArchive.length})
          </h3>
        </div>
        <div className="divide-y divide-[#FAF7F0]/8">
          {motmArchive.map((m) => {
            const tm = getTeamById(data, m.motm?.teamId);
            return (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
              >
                <div className="flex items-center gap-3">
                  <Link
                    href={`/matches/${m.matchNumber}`}
                    className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border border-[#D4A017]/35 bg-[#D4A017]/15 font-display text-xs font-bold text-[#F2C14E]"
                  >
                    <span>M{padMatchNumber(m.matchNumber)}</span>
                  </Link>
                  <TeamBadge team={tm} size="sm" />
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
                      Man of the Match • {formatMatchDateShort(m.date)}
                    </p>
                    <p className="font-display text-base">
                      <PlayerLink
                        playerId={m.motm?.playerId}
                        teamId={m.motm?.teamId}
                        fallbackName={m.motm?.player}
                        gradient
                      />
                    </p>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold text-[#F2C14E]">{m.motm?.performance}</p>
                  <p className="text-[11px] text-[#FAF7F0]/55">{tm?.name}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
