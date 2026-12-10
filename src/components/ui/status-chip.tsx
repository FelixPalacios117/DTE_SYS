"use client";

import { type ReactNode, type ComponentType } from "react";
import { type LucideProps } from "lucide-react";

export type StatusTone = "primary" | "info" | "success" | "warning" | "error" | "violet" | "default";

const TONE_CLASSES: Record<StatusTone, { text: string; bg: string; border: string; iconBg: string; dot: string }> = {
  primary: {
    text: "text-primary",
    bg: "bg-primary/10",
    border: "border-primary/20",
    iconBg: "bg-primary/15",
    dot: "bg-primary",
  },
  info: {
    text: "text-foreground",
    bg: "bg-muted",
    border: "border-border",
    iconBg: "bg-muted",
    dot: "bg-foreground",
  },
  success: {
    text: "text-emerald-700 dark:text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/25",
    iconBg: "bg-emerald-500/15",
    dot: "bg-emerald-500",
  },
  warning: {
    text: "text-amber-700 dark:text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/25",
    iconBg: "bg-amber-500/15",
    dot: "bg-amber-500",
  },
  error: {
    text: "text-rose-700 dark:text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/25",
    iconBg: "bg-rose-500/15",
    dot: "bg-rose-500",
  },
  violet: {
    text: "text-sky-700 dark:text-sky-300",
    bg: "bg-sky-500/10",
    border: "border-sky-500/25",
    iconBg: "bg-sky-500/15",
    dot: "bg-sky-500",
  },
  default: {
    text: "text-muted-foreground",
    bg: "bg-muted",
    border: "border-border",
    iconBg: "bg-muted",
    dot: "bg-muted-foreground",
  },
};

export function StatusChip({
  label,
  tone = "default",
  icon: Icon,
  pulse = false,
}: {
  label: string;
  tone?: StatusTone;
  icon?: ComponentType<LucideProps>;
  pulse?: boolean;
}) {
  const t = TONE_CLASSES[tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border ${t.bg} ${t.text} ${t.border} shrink-0 select-none`}
    >
      {pulse && (
        <span className="relative flex size-1.5">
          <span className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${t.dot}`} />
          <span className={`relative inline-flex size-1.5 rounded-full ${t.dot}`} />
        </span>
      )}
      {Icon && !pulse && <Icon className="size-3 shrink-0" />}
      <span>{label}</span>
    </span>
  );
}

export function MetaTag({
  label,
  value,
  tone = "default",
  icon: Icon,
}: {
  label: string;
  value: ReactNode;
  tone?: StatusTone;
  icon?: ComponentType<LucideProps>;
}) {
  const t = TONE_CLASSES[tone];

  return (
    <div
      className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border text-xs ${t.bg} ${t.border} shrink-0`}
    >
      {Icon && (
        <div className={`size-5 rounded-full flex items-center justify-center shrink-0 ${t.iconBg}`}>
          <Icon className={`size-3 ${t.text}`} />
        </div>
      )}
      <div className="flex items-center gap-1 leading-none">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}:
        </span>
        <span className={`text-[11.5px] font-bold font-mono tabular-nums ${t.text}`}>
          {value}
        </span>
      </div>
    </div>
  );
}
