"use client";

import React from "react";

export type ProExpressLogoProps = {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "hero";
  variant?: "crest" | "mark" | "text-lockup" | "full" | "automotive" | "badge" | "hero";
  alt?: string;
  priority?: boolean;
};

/**
 * Authentic Pro Express Automotive Vector Mark
 * Razor-sharp at any resolution, pixel-perfect in both Dark and Light modes.
 */
export function ProExpressMark({
  size = 32,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden transition-transform duration-200 hover:scale-105 select-none ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-label="Pro Express Logo"
    >
      <svg
        viewBox="0 0 48 48"
        width={size}
        height={size}
        fill="none"
        className="size-full"
      >
        <defs>
          {/* Deep Lustrous Obsidian / Crimson Gradient */}
          <linearGradient id="peMarkBg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E0507" />
            <stop offset="45%" stopColor="#0F0F14" />
            <stop offset="100%" stopColor="#050507" />
          </linearGradient>

          {/* Polished Chrome Metallic Silhouette */}
          <linearGradient id="peChrome" x1="6" y1="12" x2="42" y2="34" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#F4F4F5" />
            <stop offset="70%" stopColor="#D4D4D8" />
            <stop offset="100%" stopColor="#A1A1AA" />
          </linearGradient>

          {/* Pro Express Racing Red Accent */}
          <linearGradient id="peRed" x1="8" y1="33" x2="40" y2="33" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="50%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#991B1C" />
          </linearGradient>

          <filter id="peRedGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Shield Outer Frame & Bezel */}
        <rect
          x="1.5"
          y="1.5"
          width="45"
          height="45"
          rx="11"
          fill="url(#peMarkBg)"
          stroke="rgba(255,255,255,0.18)"
          strokeWidth="1.2"
        />
        <rect
          x="3"
          y="3"
          width="42"
          height="42"
          rx="9.5"
          stroke="rgba(239,68,68,0.35)"
          strokeWidth="0.8"
        />

        {/* Aerodynamic Sports Car Roofline & A-Pillar (Authentic Silhouette) */}
        <path
          d="M7 29 C9 24, 15 19, 21 16 C25 14, 30 13, 34 14 C38 15, 41 18, 42 22 C41 24, 39 25, 37 25 C39 24, 40 22, 38 20 C35 17, 31 16, 27 17 C22 19, 16 23, 11 28 C9 29, 8 30, 7 29 Z"
          fill="url(#peChrome)"
        />

        {/* Window Cutout with Racing Tint */}
        <path
          d="M22 17.5 C25 15.5, 29 14.8, 33 15.2 L33 20.5 C29 21, 25 22, 22 23 Z"
          fill="rgba(239,68,68,0.35)"
          stroke="#EF4444"
          strokeWidth="0.6"
        />
        <path
          d="M34 15.5 C36.5 16, 38.5 17.5, 39.5 19.5 L34 20.5 Z"
          fill="rgba(239,68,68,0.25)"
          stroke="#EF4444"
          strokeWidth="0.6"
        />

        {/* Lower Sweeping Aero Beltline */}
        <path
          d="M6 30 C12 26.5, 22 25, 34 25 C37 25, 40 25.5, 42 26 C40 26.8, 36 27, 32 27 C22 27, 13 28.5, 6 31 Z"
          fill="url(#peChrome)"
        />

        {/* Racing Speedline Underbody */}
        <path
          d="M8 34.5 C16 33.5, 28 33, 40 33.5"
          stroke="url(#peRed)"
          strokeWidth="2.2"
          strokeLinecap="round"
          filter="url(#peRedGlow)"
        />

        {/* Apex Racing Indicator */}
        <circle cx="9.5" cy="11.5" r="1.5" fill="#EF4444" />
      </svg>
    </div>
  );
}

/**
 * Full Horizontal Vector Pro Express Brand Lockup
 */
export function ProExpressFullLogo({
  className = "",
  width = 240,
}: {
  className?: string;
  width?: number;
}) {
  const height = Math.round((width * 84) / 280);
  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <svg
        viewBox="0 0 280 84"
        width={width}
        height={height}
        fill="none"
        className="size-full"
      >
        <defs>
          <linearGradient id="fullPeChrome" x1="10" y1="10" x2="270" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="40%" stopColor="#F4F4F5" />
            <stop offset="70%" stopColor="#D4D4D8" />
            <stop offset="100%" stopColor="#A1A1AA" />
          </linearGradient>
          <linearGradient id="fullPeRed" x1="15" y1="70" x2="265" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#EF4444" />
            <stop offset="60%" stopColor="#DC2626" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id="fullProFill" x1="15" y1="44" x2="90" y2="72" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="50%" stopColor="#18181B" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
        </defs>

        {/* The Dynamic Sports Car Silhouette */}
        <path
          d="M12 44 C15 36, 26 28, 48 22 C70 16, 110 10, 160 8 C200 7, 235 12, 252 20 C258 23, 264 28, 262 34 C260 38, 254 41, 248 42 C253 39, 256 35, 253 30 C246 22, 222 17, 185 15 C140 13, 90 19, 58 27 C38 32, 22 39, 14 45 Z"
          fill="url(#fullPeChrome)"
        />

        {/* Windows */}
        <path
          d="M105 18 C128 14, 155 12.5, 180 13 L180 23.5 C155 24.5, 128 26.5, 105 30 Z"
          fill="rgba(239,68,68,0.3)"
          stroke="#EF4444"
          strokeWidth="0.8"
        />
        <path
          d="M184 13 C205 14, 225 17, 240 21.5 L184 23.5 Z"
          fill="rgba(239,68,68,0.2)"
          stroke="#EF4444"
          strokeWidth="0.8"
        />

        {/* Lower Body Line */}
        <path
          d="M10 46 C28 40, 68 35, 120 34 C180 33, 225 36, 255 40 C248 41.5, 220 40, 175 40 C110 40, 55 43, 10 48 Z"
          fill="url(#fullPeChrome)"
        />

        {/* PRO */}
        <g transform="skewX(-14)">
          <text
            x="32"
            y="70"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="24"
            fill="url(#fullProFill)"
            stroke="#DC2626"
            strokeWidth="1.2"
            letterSpacing="1"
          >
            PRO
          </text>
        </g>

        {/* EXPRESS */}
        <g transform="skewX(-14)">
          <text
            x="105"
            y="70"
            fontFamily="system-ui, -apple-system, sans-serif"
            fontWeight="900"
            fontSize="23"
            fill="url(#fullPeChrome)"
            stroke="#EF4444"
            strokeWidth="0.8"
            letterSpacing="3.5"
          >
            EXPRESS
          </text>
        </g>

        {/* Underlines */}
        <path d="M22 75 L86 75" stroke="url(#fullPeRed)" strokeWidth="2.8" strokeLinecap="round" />
        <path d="M106 75 L260 75" stroke="url(#fullPeRed)" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    </div>
  );
}

export function ProExpressLogo({
  className = "",
  size = "md",
  variant = "crest",
}: ProExpressLogoProps) {
  const sizeMap = {
    xs: 24,
    sm: 28,
    md: 36,
    lg: 48,
    xl: 64,
    hero: 80,
  };

  const fullWidthMap = {
    xs: 120,
    sm: 160,
    md: 220,
    lg: 280,
    xl: 340,
    hero: 400,
  };

  const px = sizeMap[size];

  // 1. Crest / Mark (Official high-res 3D chrome emblem from logofinal.png)
  if (variant === "crest" || variant === "mark") {
    return (
      <div
        className={`relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden ring-1 ring-primary/35 shadow-md shadow-red-950/40 select-none transition-transform hover:scale-105 ${className}`}
        style={{ width: `${px}px`, height: `${px}px` }}
      >
        <img
          src="/logo-crest-final.png"
          alt="PRO EXPRESS"
          width={px}
          height={px}
          className="size-full object-cover"
        />
      </div>
    );
  }

  // 2. Text Lockup (Crest + Pro Express Typography)
  if (variant === "text-lockup") {
    return (
      <div className={`inline-flex items-center gap-2.5 ${className}`}>
        <div
          className="relative inline-flex items-center justify-center shrink-0 rounded-xl overflow-hidden ring-1 ring-primary/35 shadow-md shadow-red-950/40 select-none"
          style={{ width: `${px}px`, height: `${px}px` }}
        >
          <img
            src="/logo-crest-final.png"
            alt="PRO EXPRESS"
            width={px}
            height={px}
            className="size-full object-cover"
          />
        </div>
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5 leading-none">
            <span className="font-black text-sm tracking-tight text-zinc-950 dark:text-white uppercase">
              PRO EXPRESS
            </span>
            <span className="rounded bg-primary/15 dark:bg-primary/20 px-1.5 py-0.5 text-[9px] font-bold text-primary">
              2.0
            </span>
          </div>
          <span className="text-[10px] font-semibold tracking-wider text-muted-foreground mt-1 uppercase">
            TALLER AUTOMOTRIZ & DTE
          </span>
        </div>
      </div>
    );
  }

  // 3. Full / Automotive Lockup (High-res 3D chrome car and wordmark from logofinal.png)
  const width = fullWidthMap[size];
  const height = Math.round((width * 420) / 1168);
  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-xl select-none ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <img
        src="/logo-horizontal-final.png"
        alt="PRO EXPRESS"
        width={width}
        height={height}
        className="size-full object-contain"
      />
    </div>
  );
}
