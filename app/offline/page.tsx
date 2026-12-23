"use client";

import Link from "next/link";
import Image from "next/image";
import { RefreshCw, WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
      <div className="glass-card-elevated w-full max-w-md space-y-5 rounded-3xl p-7">
        <div className="relative mx-auto h-24 w-20">
          <Image
            src="/images/npl-trophy.png"
            alt="NPL Championship Trophy"
            width={80}
            height={96}
            className="h-full w-full object-contain opacity-90 drop-shadow-[0_10px_24px_rgba(212,160,23,0.35)]"
          />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-[#F57C00]/45 bg-[#F57C00]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-[0.12em] text-[#FFB74D]">
          <WifiOff className="h-3.5 w-3.5" />
          You Are Offline
        </div>

        <div className="space-y-1.5">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-[#FAF7F0]">
            No Internet Connection
          </h2>
          <p className="text-xs leading-relaxed text-[#FAF7F0]/70">
            Live updates need a connection, but previously cached NPL Rangpur-3 pages remain available offline.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.1em] text-[#081426] hover:bg-[#F2C14E]"
        >
          <RefreshCw className="h-4 w-4" />
          Retry Connection
        </button>

        <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-semibold">
          <Link
            href="/"
            className="rounded-lg border border-[#FAF7F0]/12 bg-[#081426]/80 px-2 py-2 text-[#FAF7F0]/80 hover:border-[#D4A017]/50"
          >
            Home
          </Link>
          <Link
            href="/table"
            className="rounded-lg border border-[#FAF7F0]/12 bg-[#081426]/80 px-2 py-2 text-[#FAF7F0]/80 hover:border-[#D4A017]/50"
          >
            Table
          </Link>
          <Link
            href="/matches"
            className="rounded-lg border border-[#FAF7F0]/12 bg-[#081426]/80 px-2 py-2 text-[#FAF7F0]/80 hover:border-[#D4A017]/50"
          >
            Matches
          </Link>
        </div>
      </div>
    </div>
  );
}
