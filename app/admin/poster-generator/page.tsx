"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Image as ImageIcon, RefreshCw, Share2 } from "lucide-react";
import { useSeason } from "@/components/SeasonProvider";
import { getTeamById } from "@/lib/seasons";
import { resolvePlayerName } from "@/lib/playerRegistry";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";
import type { Match, StandingRow, Team, TournamentData } from "@/types/tournament";

type PosterMode = "upcoming" | "result" | "points";
type PosterRatio = "1:1" | "4:5";

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

async function renderPosterCanvas(
  canvas: HTMLCanvasElement,
  mode: PosterMode,
  ratio: PosterRatio,
  data: TournamentData,
  standings: StandingRow[],
  selectedMatch?: Match
) {
  const W = 1080;
  const H = ratio === "4:5" ? 1350 : 1080;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Royal Navy Stadium Gradient
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#102542");
  bg.addColorStop(0.5, "#0B1B32");
  bg.addColorStop(1, "#060F1D");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Gold top glow
  const glow = ctx.createRadialGradient(W / 2, 160, 20, W / 2, 160, 420);
  glow.addColorStop(0, "rgba(212,160,23,0.32)");
  glow.addColorStop(1, "rgba(212,160,23,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 650);

  // Outer Gold Frame
  roundRect(ctx, 34, 34, W - 68, H - 68, 36);
  ctx.strokeStyle = "rgba(212,160,23,0.6)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top Header Assets
  const trophyImg = await loadImg("/images/npl-trophy.png");
  if (trophyImg) {
    const th = 120;
    const tw = (trophyImg.width / trophyImg.height) * th;
    ctx.drawImage(trophyImg, W / 2 - tw / 2, 74, tw, th);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#FAF7F0";
  ctx.font = "700 46px Oswald, sans-serif";
  ctx.fillText("NOURISH PREMIER LEAGUE", W / 2, 244);

  ctx.fillStyle = "#D4A017";
  ctx.font = "600 22px Montserrat, sans-serif";
  const subtitle =
    mode === "upcoming"
      ? `${data.season.label.toUpperCase()}  •  MATCH ANNOUNCEMENT`
      : mode === "result"
      ? `${data.season.label.toUpperCase()}  •  OFFICIAL MATCH RESULT`
      : `${data.season.label.toUpperCase()}  •  UPDATED POINTS TABLE`;
  ctx.fillText(subtitle, W / 2, 286);

  const midY = ratio === "4:5" ? 660 : 570;

  if ((mode === "upcoming" || mode === "result") && selectedMatch) {
    const t1: Team | undefined = getTeamById(data, selectedMatch.team1Id);
    const t2: Team | undefined = getTeamById(data, selectedMatch.team2Id);
    const [l1, l2] = await Promise.all([
      t1?.logo ? loadImg(t1.logo) : Promise.resolve(null),
      t2?.logo ? loadImg(t2.logo) : Promise.resolve(null),
    ]);

    const cardH = ratio === "4:5" ? 500 : 390;
    roundRect(ctx, 76, 330, W - 152, cardH, 30);
    ctx.fillStyle = "rgba(8,20,38,0.86)";
    ctx.fill();
    ctx.strokeStyle = "rgba(250,247,240,0.16)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#F2C14E";
    ctx.font = "700 26px Oswald, sans-serif";
    ctx.fillText(
      `MATCH ${padMatchNumber(selectedMatch.matchNumber)}  •  ${selectedMatch.leg.toUpperCase()}`,
      W / 2,
      392
    );

    const logoSize = 156;
    if (l1) ctx.drawImage(l1, 172, 430, logoSize, logoSize);
    if (l2) ctx.drawImage(l2, W - 172 - logoSize, 430, logoSize, logoSize);

    ctx.fillStyle = "#FAF7F0";
    ctx.font = "700 25px Montserrat, sans-serif";
    ctx.fillText(t1?.name ?? selectedMatch.team1Label ?? "TBD", 250, 628);
    ctx.fillText(t2?.name ?? selectedMatch.team2Label ?? "TBD", W - 250, 628);

    ctx.fillStyle = "#D4A017";
    ctx.font = "700 48px Oswald, sans-serif";
    ctx.fillText("VS", W / 2, 530);

    if (mode === "result") {
      const i1 = selectedMatch.innings?.find((i) => i.teamId === t1?.id);
      const i2 = selectedMatch.innings?.find((i) => i.teamId === t2?.id);
      ctx.fillStyle = selectedMatch.winnerId === t1?.id ? "#F2C14E" : "#FAF7F0";
      ctx.font = "700 48px Oswald, sans-serif";
      ctx.fillText(i1 ? `${i1.runs}/${i1.wickets} (${i1.overs})` : "—", 250, 686);

      ctx.fillStyle = selectedMatch.winnerId === t2?.id ? "#F2C14E" : "#FAF7F0";
      ctx.fillText(i2 ? `${i2.runs}/${i2.wickets} (${i2.overs})` : "—", W - 250, 686);
    } else {
      ctx.fillStyle = "#4ADE80";
      ctx.font = "700 28px Oswald, sans-serif";
      ctx.fillText(
        `${formatMatchDate(selectedMatch.date)}  •  ${formatMatchTime(selectedMatch.time)} (BST)`,
        W / 2,
        692
      );
    }

    const bannerY = 330 + cardH + 34;
    if (mode === "result" && selectedMatch.resultSummary) {
      roundRect(ctx, 100, bannerY, W - 200, 74, 20);
      ctx.fillStyle = "rgba(30,107,58,0.45)";
      ctx.fill();
      ctx.strokeStyle = "rgba(74,222,128,0.5)";
      ctx.stroke();
      ctx.fillStyle = "#FAF7F0";
      ctx.font = "700 32px Oswald, sans-serif";
      ctx.fillText(selectedMatch.resultSummary.toUpperCase(), W / 2, bannerY + 48);

      if (selectedMatch.motm) {
        const motmY = bannerY + 98;
        roundRect(ctx, 100, motmY, W - 200, 128, 24);
        ctx.fillStyle = "rgba(212,160,23,0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(212,160,23,0.55)";
        ctx.stroke();

        ctx.fillStyle = "#D4A017";
        ctx.font = "700 18px Montserrat, sans-serif";
        ctx.fillText("MAN OF THE MATCH", W / 2, motmY + 34);

        const grad = ctx.createLinearGradient(320, 0, 760, 0);
        grad.addColorStop(0, "#FFD700");
        grad.addColorStop(0.5, "#FF7A00");
        grad.addColorStop(1, "#00E5FF");
        ctx.fillStyle = grad;
        ctx.font = "700 44px Oswald, sans-serif";
        ctx.fillText(
          resolvePlayerName(data.players, selectedMatch.motm.playerId, selectedMatch.motm.player).toUpperCase(),
          W / 2,
          motmY + 80
        );
        ctx.fillStyle = "rgba(250,247,240,0.85)";
        ctx.font = "500 18px Montserrat, sans-serif";
        ctx.fillText(selectedMatch.motm.performance.slice(0, 65), W / 2, motmY + 110);
      }
    } else {
      roundRect(ctx, 100, bannerY, W - 200, 86, 22);
      ctx.fillStyle = "rgba(212,160,23,0.18)";
      ctx.fill();
      ctx.strokeStyle = "rgba(212,160,23,0.5)";
      ctx.stroke();
      ctx.fillStyle = "#F2C14E";
      ctx.font = "700 28px Oswald, sans-serif";
      ctx.fillText(
        `VENUE: ${selectedMatch.venue.toUpperCase()}  •  ${data.season.oversPerInnings} OVERS`,
        W / 2,
        bannerY + 52
      );
    }
  } else {
    // Updated 4-Team Points Table Poster
    const rowH = ratio === "4:5" ? 132 : 108;
    const tableTop = 340;
    roundRect(ctx, 64, tableTop, W - 128, 76 + standings.length * rowH, 28);
    ctx.fillStyle = "rgba(8,20,38,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212,160,23,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header bar
    ctx.textAlign = "left";
    ctx.fillStyle = "#D4A017";
    ctx.font = "700 20px Oswald, sans-serif";
    ctx.fillText("#", 98, tableTop + 48);
    ctx.fillText("TEAM", 148, tableTop + 48);
    ctx.textAlign = "center";
    ctx.fillText("P", 600, tableTop + 48);
    ctx.fillText("W", 670, tableTop + 48);
    ctx.fillText("L", 740, tableTop + 48);
    ctx.fillText("PTS", 830, tableTop + 48);
    ctx.textAlign = "right";
    ctx.fillText("NRR", W - 98, tableTop + 48);

    const logos = await Promise.all(
      standings.map((s) => (s.team.logo ? loadImg(s.team.logo) : Promise.resolve(null)))
    );

    standings.forEach((row, idx) => {
      const y = tableTop + 76 + idx * rowH;
      if (idx < data.season.topQualifiers) {
        ctx.fillStyle = "rgba(30,107,58,0.16)";
        ctx.fillRect(66, y, W - 132, rowH - 2);
      }
      ctx.strokeStyle = "rgba(250,247,240,0.08)";
      ctx.beginPath();
      ctx.moveTo(84, y);
      ctx.lineTo(W - 84, y);
      ctx.stroke();

      const cy = y + rowH / 2 + 10;
      ctx.textAlign = "left";
      ctx.fillStyle = row.qualified ? "#F2C14E" : "#FAF7F0";
      ctx.font = "700 32px Oswald, sans-serif";
      ctx.fillText(String(row.rank), 96, cy);

      if (logos[idx]) {
        ctx.drawImage(logos[idx]!, 144, y + (rowH - 58) / 2, 58, 58);
      }
      ctx.fillStyle = "#FAF7F0";
      ctx.font = "700 26px Montserrat, sans-serif";
      ctx.fillText(
        `${row.team.name}${row.qualified ? " (Q)" : ""}`,
        218,
        cy - 2
      );

      ctx.textAlign = "center";
      ctx.font = "600 28px Oswald, sans-serif";
      ctx.fillText(String(row.played), 600, cy);
      ctx.fillStyle = "#4ADE80";
      ctx.fillText(String(row.won), 670, cy);
      ctx.fillStyle = "#F87171";
      ctx.fillText(String(row.lost), 740, cy);
      ctx.fillStyle = "#F2C14E";
      ctx.font = "700 34px Oswald, sans-serif";
      ctx.fillText(String(row.points), 830, cy);

      ctx.textAlign = "right";
      ctx.fillStyle = row.nrr >= 0 ? "#4ADE80" : "#F87171";
      ctx.font = "700 28px Oswald, sans-serif";
      ctx.fillText(row.nrrFormatted, W - 98, cy);
    });
  }

  // Footer
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(250,247,240,0.62)";
  ctx.font = "600 20px Montserrat, sans-serif";
  ctx.fillText(
    `Play. Bond. Celebrate.  •  ${data.league.organizer}`,
    W / 2,
    H - 68
  );
  void midY;
}

export default function PosterGeneratorPage() {
  const { data, standings } = useSeason();
  const [mode, setMode] = useState<PosterMode>("result");
  const [ratio, setRatio] = useState<PosterRatio>("1:1");
  const [selectedMatchId, setSelectedMatchId] = useState<string>("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(false);

  const matchOptions = useMemo(() => {
    const sorted = [...data.matches].sort((a, b) => a.matchNumber - b.matchNumber);
    if (mode === "result") return sorted.filter((m) => m.status === "completed");
    if (mode === "upcoming") return sorted.filter((m) => m.status !== "completed");
    return sorted;
  }, [data.matches, mode]);

  const activeMatch = useMemo(() => {
    const found = matchOptions.find((m) => m.id === selectedMatchId);
    if (found) return found;
    return mode === "result"
      ? matchOptions[matchOptions.length - 1]
      : matchOptions[0];
  }, [matchOptions, selectedMatchId, mode]);

  const draw = useCallback(async () => {
    if (!canvasRef.current) return;
    setRendering(true);
    await renderPosterCanvas(
      canvasRef.current,
      mode,
      ratio,
      data,
      standings,
      activeMatch
    );
    setRendering(false);
  }, [mode, ratio, data, standings, activeMatch]);

  useEffect(() => {
    void draw();
  }, [draw]);

  const handleDownload = () => {
    if (!canvasRef.current) return;
    const url = canvasRef.current.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = `npl_${mode}_${ratio.replace(":", "x")}.png`;
    a.click();
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;
    canvasRef.current.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `npl_${mode}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: "NPL Rangpur-3 Poster", files: [file] }).catch(() => {});
      } else {
        handleDownload();
      }
    }, "image/png");
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80 hover:border-[#D4A017]/60 hover:text-[#F2C14E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Admin Dashboard
        </Link>
        <button
          type="button"
          onClick={() => void draw()}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#FAF7F0]/15 bg-[#081426]/80 px-3 py-2 text-xs font-semibold text-[#FAF7F0]/80"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${rendering ? "animate-spin" : ""}`} />
          Redraw
        </button>
      </div>

      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
          NPL Royal Navy &amp; Gold Broadcast Studio
        </p>
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0] sm:text-3xl">
          Match Poster Generator
        </h2>
        <p className="text-xs text-[#FAF7F0]/65">
          Auto-generate downloadable 1:1 (Square) or 4:5 (Feed) PNG posters straight from live database data
        </p>
      </div>

      {/* Controls */}
      <div className="glass-card grid gap-4 rounded-2xl p-4 sm:grid-cols-3">
        <div>
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            Poster Template
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "upcoming", label: "Match" },
                { id: "result", label: "Result" },
                { id: "points", label: "Table" },
              ] as { id: PosterMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                id={`poster-mode-${opt.id}`}
                onClick={() => {
                  setMode(opt.id);
                  setSelectedMatchId("");
                }}
                className={`cursor-pointer rounded-lg py-2 font-display text-xs font-bold uppercase ${
                  mode === opt.id
                    ? "bg-[#D4A017] text-[#081426]"
                    : "bg-[#081426] text-[#FAF7F0]/75"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            Aspect Ratio
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(["1:1", "4:5"] as PosterRatio[]).map((r) => (
              <button
                key={r}
                type="button"
                id={`poster-ratio-${r.replace(":", "x")}`}
                onClick={() => setRatio(r)}
                className={`cursor-pointer rounded-lg py-2 font-display text-xs font-bold ${
                  ratio === r
                    ? "bg-[#D4A017] text-[#081426]"
                    : "bg-[#081426] text-[#FAF7F0]/75"
                }`}
              >
                {r} {r === "1:1" ? "(1080×1080)" : "(1080×1350)"}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#D4A017]">
            {mode === "points" ? "Standings Source" : "Select Match"}
          </p>
          {mode === "points" ? (
            <div className="rounded-lg border border-[#1E6B3A]/40 bg-[#1E6B3A]/15 px-3 py-2 text-xs font-semibold text-[#4ADE80]">
              Live {data.season.label} Table ({standings.length} teams)
            </div>
          ) : (
            <select
              value={activeMatch?.id ?? ""}
              onChange={(e) => setSelectedMatchId(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-[#FAF7F0]/15 bg-[#081426] px-3 py-2 text-xs font-semibold text-[#FAF7F0]"
            >
              {matchOptions.map((m) => (
                <option key={m.id} value={m.id}>
                  M{padMatchNumber(m.matchNumber)}: {getTeamById(data, m.team1Id)?.shortName ?? m.team1Label ?? "TBD"} vs {getTeamById(data, m.team2Id)?.shortName ?? m.team2Label ?? "TBD"}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Live Canvas Preview */}
      <div className="glass-card-elevated mx-auto max-w-lg space-y-4 rounded-3xl p-4">
        <div className="flex items-center justify-between text-xs text-[#FAF7F0]/70">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <ImageIcon className="h-4 w-4 text-[#D4A017]" />
            Live PNG Preview ({ratio === "4:5" ? "1080×1350" : "1080×1080"})
          </span>
          {rendering && <span className="text-[#F2C14E]">Rendering…</span>}
        </div>
        <div className="overflow-hidden rounded-2xl border border-[#D4A017]/35 bg-[#081426]">
          <canvas ref={canvasRef} className="h-auto w-full block" />
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            id="poster-download-png"
            onClick={handleDownload}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] py-3 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E]"
          >
            <Download className="h-4 w-4" />
            Download PNG
          </button>
          <button
            type="button"
            id="poster-share-btn"
            onClick={() => void handleShare()}
            className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1E6B3A] py-3 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:bg-[#258247]"
          >
            <Share2 className="h-4 w-4" />
            Share Poster
          </button>
        </div>
      </div>
    </div>
  );
}
