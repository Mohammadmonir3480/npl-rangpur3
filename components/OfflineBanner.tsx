"use client";

import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const syncStatus = () => setOffline(!navigator.onLine);
    const t = window.setTimeout(syncStatus, 0);
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-[#F57C00]/45 bg-[#2A1708]/95 px-4 py-2 text-center text-[11px] font-semibold text-[#FFE0B2]"
    >
      <span className="inline-flex items-center gap-1.5">
        <WifiOff className="h-3.5 w-3.5 text-[#FFB74D]" />
        Offline mode — showing cached NPL Rangpur-3 data. Reconnect for live scores.
      </span>
    </div>
  );
}
