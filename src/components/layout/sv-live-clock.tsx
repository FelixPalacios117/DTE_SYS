"use client";

import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

export function SvLiveClock() {
  const [timeStr, setTimeStr] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = new Intl.DateTimeFormat("es-SV", {
        timeZone: "America/El_Salvador",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      }).format(now);
      setTimeStr(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  if (!timeStr) return null;

  return (
    <div
      title="Hora oficial de emisión en El Salvador (CST / UTC-6)"
      className="hidden min-[540px]:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-border bg-card text-xs font-medium tabular-nums text-muted-foreground select-none"
    >
      <Clock className="size-3.5 shrink-0" />
      <span>{timeStr}</span>
      <span className="text-[10px] font-semibold text-muted-foreground/70">SV</span>
    </div>
  );
}
