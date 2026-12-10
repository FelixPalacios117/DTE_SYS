"use client";

import { type ReactNode, type ComponentType } from "react";
import { type LucideProps } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AppPageHeaderProps {
  section: string;
  title: string;
  subtitle?: string;
  icon: ComponentType<LucideProps>;
  action?: ReactNode;
  extraChip?: ReactNode;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  className?: string;
}

export function AppPageHeader({
  section,
  title,
  subtitle,
  icon: Icon,
  action,
  extraChip,
  className,
}: AppPageHeaderProps) {
  return (
    <header className={cn("mb-6 dte-surface accent-top-line p-5 sm:p-6 shadow-sm", className)}>
      <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-start sm:items-center gap-4">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent border border-primary/25 text-primary shadow-2xs">
            <Icon className="size-6 stroke-[2.2]" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary font-mono">
              {section}
            </p>
            <h1 className="mt-0.5 text-xl sm:text-2xl lg:text-[26px] font-extrabold leading-tight tracking-tight text-foreground">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1 line-clamp-2 max-w-3xl text-xs sm:text-[13px] text-muted-foreground leading-relaxed">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>

        {extraChip || action ? (
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 lg:shrink-0 lg:justify-end [&_a]:min-h-9 [&_button]:min-h-9">
            {extraChip ? <div className="shrink-0">{extraChip}</div> : null}
            {action ? <div className="shrink-0 flex items-center gap-2">{action}</div> : null}
          </div>
        ) : null}
      </div>
    </header>
  );
}
