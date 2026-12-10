"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface ProExpressWordmarkProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "hero";
  align?: "left" | "center" | "right";
  glow?: boolean;
}

/**
 * Authentic HTML/CSS Pro Express Automotive Wordmark.
 * Precision-engineered to match the official brand photo:
 * - Heavy slanted racing "PRO" (black/white) + "EXPRESS" (vivid automotive red)
 * - Symmetrical red accent rules perfectly framing "TALLER AUTOMOTRIZ"
 * - 100% Pure HTML/CSS flexbox: zero hardcoded SVG offsets, zero layout shifts, native font antialiasing.
 */
export function ProExpressWordmark({
  className = "",
  size = "md",
  align = "left",
  glow = false,
}: ProExpressWordmarkProps) {
  const sizeMap = {
    xs: {
      pro: "text-[18px]",
      sub: "text-[7.5px] tracking-[0.24em]",
      gap: "gap-1.5 mt-0.5",
      line: "h-[1.5px]",
      pl: "pl-[0.24em]",
      spacing: "ml-1",
    },
    sm: {
      pro: "text-[23px] sm:text-[25px]",
      sub: "text-[9px] sm:text-[9.5px] tracking-[0.26em]",
      gap: "gap-2 mt-1",
      line: "h-[2px]",
      pl: "pl-[0.26em]",
      spacing: "ml-1.5",
    },
    md: {
      pro: "text-[32px] sm:text-[36px]",
      sub: "text-[11px] sm:text-[12px] tracking-[0.28em]",
      gap: "gap-2.5 mt-1.5",
      line: "h-[2px]",
      pl: "pl-[0.28em]",
      spacing: "ml-1.5 sm:ml-2",
    },
    lg: {
      pro: "text-[42px] sm:text-[48px]",
      sub: "text-[13px] sm:text-[14.5px] tracking-[0.3em]",
      gap: "gap-3 mt-2",
      line: "h-[2.5px]",
      pl: "pl-[0.3em]",
      spacing: "ml-2 sm:ml-2.5",
    },
    hero: {
      pro: "text-[48px] sm:text-[58px] lg:text-[66px]",
      sub: "text-[14px] sm:text-[17px] lg:text-[19px] tracking-[0.32em]",
      gap: "gap-3 sm:gap-3.5 mt-2 sm:mt-2.5",
      line: "h-[2.5px] sm:h-[3px]",
      pl: "pl-[0.32em]",
      spacing: "ml-2.5 sm:ml-3",
    },
  }[size];

  return (
    <div
      className={cn(
        "inline-flex flex-col select-none",
        align === "center" ? "items-center" : align === "right" ? "items-end" : "items-start",
        className
      )}
      aria-label="Pro Express Taller Automotriz"
    >
      {/* ── ROW 1: PRO EXPRESS (Bold Racing Slanted Wordmark) ── */}
      <div
        className={cn(
          "inline-flex items-baseline font-black leading-none italic uppercase",
          sizeMap.pro
        )}
        style={{
          fontFamily:
            "'Montserrat', 'Chakra Petch', 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif",
          transform: "skewX(-11deg)",
          transformOrigin: "left bottom",
          letterSpacing: "-0.025em",
        }}
      >
        <span className="text-zinc-950 dark:text-white transition-colors duration-200">
          PRO
        </span>
        <span
          className={cn(
            "text-red-600 dark:text-red-500 transition-colors duration-200",
            sizeMap.spacing
          )}
          style={{
            textShadow: glow ? "0 0 24px rgba(220,38,38,0.45)" : undefined,
          }}
        >
          EXPRESS
        </span>
      </div>

      {/* ── ROW 2: — TALLER AUTOMOTRIZ — (Symmetrical Framed Subtitle) ── */}
      <div
        className={cn(
          "flex items-center justify-between w-full select-none",
          sizeMap.gap
        )}
      >
        <span
          className={cn(
            "flex-1 bg-red-600 dark:bg-red-500 rounded-full transition-colors duration-200",
            sizeMap.line
          )}
        />
        <span
          className={cn(
            "font-extrabold uppercase whitespace-nowrap text-zinc-800 dark:text-zinc-100 transition-colors duration-200",
            sizeMap.sub,
            sizeMap.pl
          )}
          style={{
            fontFamily:
              "'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
            fontStyle: "normal",
          }}
        >
          TALLER AUTOMOTRIZ
        </span>
        <span
          className={cn(
            "flex-1 bg-red-600 dark:bg-red-500 rounded-full transition-colors duration-200",
            sizeMap.line
          )}
        />
      </div>
    </div>
  );
}
