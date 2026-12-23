"use client";

import { useEffect, useState } from "react";
import { Check, Download, Share2, Sparkles, X } from "lucide-react";
import type { Match, Team, TournamentData } from "@/types/tournament";
import { getTeamById } from "@/lib/seasons";
import { resolvePlayerName } from "@/lib/playerRegistry";
import { formatMatchDate, formatMatchTime, padMatchNumber } from "@/lib/format";
import { buildMatchShareText } from "@/lib/share";

interface ShareMatchCardProps {
  match: Match;
  data: TournamentData;
  buttonId?: string;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(" ");
  let line = "";
  let currY = y;
  for (let n = 0; n < words.length; n++) {
    const testLine = line + words[n] + " ";
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currY);
      line = words[n] + " ";
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line.trim(), x, currY);
}

async function generateMatchCardBlob(
  match: Match,
  data: TournamentData,
  team1?: Team,
  team2?: Team
): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Deep Royal Navy stadium gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, 1080);
  bg.addColorStop(0, "#102542");
  bg.addColorStop(0.55, "#0B1B32");
  bg.addColorStop(1, "#061020");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle gold radial glow behind trophy
  const glow = ctx.createRadialGradient(540, 160, 20, 540, 160, 360);
  glow.addColorStop(0, "rgba(212,160,23,0.28)");
  glow.addColorStop(1, "rgba(212,160,23,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 600);

  // Outer gold border frame
  drawRoundedRect(ctx, 36, 36, 1008, 1008, 36);
  ctx.strokeStyle = "rgba(212, 160, 23, 0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top gold hairline
  const rule = ctx.createLinearGradient(80, 0, 1000, 0);
  rule.addColorStop(0, "transparent");
  rule.addColorStop(0.5, "#F2C14E");
  rule.addColorStop(1, "transparent");
  ctx.fillStyle = rule;
  ctx.fillRect(80, 74, 920, 4);

  // Load real images in parallel
  const [trophyImg, logo1Img, logo2Img] = await Promise.all([
    loadImg("/images/npl-trophy.png"),
    team1?.logo ? loadImg(team1.logo) : Promise.resolve(null),
    team2?.logo ? loadImg(team2.logo) : Promise.resolve(null),
  ]);

  if (trophyImg) {
    const th = 128;
    const tw = (trophyImg.width / trophyImg.height) * th;
    ctx.drawImage(trophyImg, 540 - tw / 2, 92, tw, th);
  }

  // Header typography
  ctx.textAlign = "center";
  ctx.fillStyle = "#FAF7F0";
  ctx.font = "700 44px Oswald, sans-serif";
  ctx.fillText("NOURISH PREMIER LEAGUE", 540, 272);

  ctx.fillStyle = "#D4A017";
  ctx.font = "600 24px Montserrat, sans-serif";
  ctx.fillText(
    `${data.season.label.toUpperCase()}  •  MATCH ${padMatchNumber(match.matchNumber)}  •  ${match.leg.toUpperCase()}`,
    540,
    314
  );

  // Teams Card
  drawRoundedRect(ctx, 80, 355, 920, 320, 28);
  ctx.fillStyle = "rgba(8, 20, 38, 0.85)";
  ctx.fill();
  ctx.strokeStyle = "rgba(250, 247, 240, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const inn1 = match.innings?.find((i) => i.teamId === team1?.id);
  const inn2 = match.innings?.find((i) => i.teamId === team2?.id);

  // Team 1
  if (logo1Img) {
    ctx.drawImage(logo1Img, 180, 392, 140, 140);
  }
  ctx.fillStyle = "#FAF7F0";
  ctx.font = "700 26px Montserrat, sans-serif";
  ctx.fillText(team1?.name ?? match.team1Label ?? "TBD", 250, 568);
  ctx.fillStyle = match.winnerId === team1?.id ? "#F2C14E" : "#FAF7F0";
  ctx.font = "700 48px Oswald, sans-serif";
  ctx.fillText(inn1 ? `${inn1.runs}/${inn1.wickets}` : "—", 250, 622);
  ctx.fillStyle = "rgba(250,247,240,0.65)";
  ctx.font = "500 22px Montserrat, sans-serif";
  ctx.fillText(inn1 ? `(${inn1.overs} ov)` : "", 250, 654);

  // VS badge
  ctx.fillStyle = "#D4A017";
  ctx.font = "700 42px Oswald, sans-serif";
  ctx.fillText("VS", 540, 520);

  // Team 2
  if (logo2Img) {
    ctx.drawImage(logo2Img, 760, 392, 140, 140);
  }
  ctx.fillStyle = "#FAF7F0";
  ctx.font = "700 26px Montserrat, sans-serif";
  ctx.fillText(team2?.name ?? match.team2Label ?? "TBD", 830, 568);
  ctx.fillStyle = match.winnerId === team2?.id ? "#F2C14E" : "#FAF7F0";
  ctx.font = "700 48px Oswald, sans-serif";
  ctx.fillText(inn2 ? `${inn2.runs}/${inn2.wickets}` : "—", 830, 622);
  ctx.fillStyle = "rgba(250,247,240,0.65)";
  ctx.font = "500 22px Montserrat, sans-serif";
  ctx.fillText(inn2 ? `(${inn2.overs} ov)` : "", 830, 654);

  // Result Banner
  if (match.resultSummary) {
    drawRoundedRect(ctx, 110, 706, 860, 70, 20);
    ctx.fillStyle = "rgba(30, 107, 58, 0.45)";
    ctx.fill();
    ctx.strokeStyle = "rgba(74, 222, 128, 0.5)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#FAF7F0";
    ctx.font = "700 32px Oswald, sans-serif";
    ctx.fillText(match.resultSummary.toUpperCase(), 540, 753);
  }

  // Man of the Match Card with Gold -> Orange -> Cyan gradient name
  if (match.motm) {
    drawRoundedRect(ctx, 110, 800, 860, 140, 24);
    ctx.fillStyle = "rgba(212, 160, 23, 0.14)";
    ctx.fill();
    ctx.strokeStyle = "rgba(212, 160, 23, 0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#D4A017";
    ctx.font = "700 20px Montserrat, sans-serif";
    ctx.fillText("MAN OF THE MATCH", 540, 838);

    const motmName = resolvePlayerName(
      data.players,
      match.motm.playerId,
      match.motm.player
    );
    const nameGrad = ctx.createLinearGradient(320, 0, 760, 0);
    nameGrad.addColorStop(0, "#FFD700");
    nameGrad.addColorStop(0.5, "#FF7A00");
    nameGrad.addColorStop(1, "#00E5FF");
    ctx.fillStyle = nameGrad;
    ctx.font = "700 44px Oswald, sans-serif";
    ctx.fillText(motmName.toUpperCase(), 540, 886);

    ctx.fillStyle = "rgba(250,247,240,0.85)";
    ctx.font = "500 19px Montserrat, sans-serif";
    wrapText(ctx, match.motm.performance, 540, 920, 780, 24);
  }

  // Footer
  ctx.fillStyle = "rgba(250,247,240,0.6)";
  ctx.font = "500 20px Montserrat, sans-serif";
  ctx.fillText(
    `${formatMatchDate(match.date)}  •  ${formatMatchTime(match.time)}  •  ${match.venue}  •  Play. Bond. Celebrate.`,
    540,
    998
  );

  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

export function ShareMatchCard({
  match,
  data,
  buttonId = "share-match-card-trigger",
}: ShareMatchCardProps) {
  const [open, setOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const team1 = getTeamById(data, match.team1Id);
  const team2 = getTeamById(data, match.team2Id);

  useEffect(() => {
    if (!open) return;
    let closedViaPop = false;
    window.history.pushState({ nplModal: "shareCard", match: match.matchNumber }, "");

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onPopState = () => {
      closedViaPop = true;
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onPopState);
      if (!closedViaPop && window.history.state?.nplModal === "shareCard") {
        window.history.back();
      }
    };
  }, [open, match.matchNumber]);

  const handleOpen = async () => {
    setOpen(true);
    setGenerating(true);
    const out = await generateMatchCardBlob(match, data, team1, team2);
    if (out) {
      setBlob(out);
      setPreviewUrl(URL.createObjectURL(out));
    }
    setGenerating(false);
  };

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement("a");
    a.href = previewUrl;
    a.download = `npl_match_${padMatchNumber(match.matchNumber)}_card.png`;
    a.click();
  };

  const handleWhatsAppShare = async () => {
    const shareText = buildMatchShareText(data, match);
    if (blob && typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
      const file = new File(
        [blob],
        `npl_match_${padMatchNumber(match.matchNumber)}.png`,
        { type: "image/png" }
      );
      if (navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            title: `NPL Match ${padMatchNumber(match.matchNumber)}`,
            text: shareText,
            files: [file],
          });
          return;
        } catch {
          // User canceled or fallback below
        }
      }
    }

    // Fallback: open WhatsApp share text link
    const waUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareText).catch(() => {});
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <>
      <button
        type="button"
        id={buttonId}
        onClick={handleOpen}
        className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#D4A017] px-4 py-2.5 font-display text-xs font-bold uppercase tracking-[0.08em] text-[#081426] shadow-md transition-colors hover:bg-[#F2C14E]"
      >
        <Sparkles className="h-4 w-4" />
        Share Match Card
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#030914]/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setOpen(false)}
        >
          <div
            className="glass-card-elevated w-full max-w-md space-y-4 rounded-3xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#D4A017]">
                  Royal Navy &amp; Gold PNG Card
                </p>
                <h3 className="font-display text-lg font-bold uppercase text-[#FAF7F0]">
                  Share Match {padMatchNumber(match.matchNumber)}
                </h3>
              </div>
              <button
                type="button"
                id="close-share-card-modal"
                onClick={() => setOpen(false)}
                className="rounded-xl border border-[#FAF7F0]/15 p-2 text-[#FAF7F0]/75 hover:text-[#FAF7F0]"
                aria-label="Close share card"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#D4A017]/35 bg-[#081426]">
              {generating || !previewUrl ? (
                <div className="flex aspect-square items-center justify-center text-xs text-[#FAF7F0]/65">
                  Rendering crisp 1080×1080 broadcast PNG…
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt={`NPL Match ${match.matchNumber} Shareable Card`}
                  className="aspect-square w-full object-contain"
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                id="download-match-card-png"
                disabled={!previewUrl}
                onClick={handleDownload}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#D4A017] px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#081426] hover:bg-[#F2C14E] disabled:opacity-40"
              >
                <Download className="h-4 w-4" />
                Download PNG
              </button>
              <button
                type="button"
                id="share-match-card-whatsapp"
                disabled={!previewUrl}
                onClick={handleWhatsAppShare}
                className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1E6B3A] px-3 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-[#FAF7F0] hover:bg-[#258247] disabled:opacity-40"
              >
                {copied ? <Check className="h-4 w-4" /> : <Share2 className="h-4 w-4" />}
                {copied ? "Copied!" : "WhatsApp"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
