"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { shareOrCopyText } from "@/lib/share";

interface ShareButtonProps {
  title: string;
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  compact?: boolean;
}

export function ShareButton({
  title,
  text,
  label = "Share",
  copiedLabel = "Copied!",
  className = "",
  compact = false,
}: ShareButtonProps) {
  const [status, setStatus] = useState<"idle" | "copied">("idle");

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const res = await shareOrCopyText(title, text);
    if (res === "copied" || res === "shared") {
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 2000);
    }
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D4A017]/35 bg-[#D4A017]/10 font-display text-[11px] font-bold uppercase tracking-[0.08em] text-[#F2C14E] transition-colors hover:border-[#D4A017] hover:bg-[#D4A017]/20 ${
        compact ? "px-2 py-1" : "px-3 py-1.5"
      } ${className}`}
      aria-label={label}
      title={label}
    >
      {status === "copied" ? (
        <>
          <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
          <span className="text-[#4ADE80]">{copiedLabel}</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          {!compact && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
