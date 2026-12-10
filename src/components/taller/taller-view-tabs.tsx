"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type TallerVista = "AGENDA" | "ORDENES" | "KANBAN" | "VEHICULOS";

type TabDef = { id: TallerVista; label: string; icon: LucideIcon; badge?: number };

export function TallerViewTabs({
  vista,
  onVistaChange,
  tabs,
  compact,
}: {
  vista: TallerVista;
  onVistaChange: (v: TallerVista) => void;
  tabs: TabDef[];
  compact?: boolean;
}) {
  return (
    <nav
      className={cn(
        "flex items-center overflow-x-auto [scrollbar-width:none]",
        compact ? "taller-seg-control" : "border-b border-border/60 pb-px gap-0.5",
      )}
      aria-label="Vistas del taller"
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = vista === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            data-active={active}
            onClick={() => onVistaChange(tab.id)}
            className={cn(
              compact
                ? cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium cursor-pointer whitespace-nowrap transition-colors",
                    !active && "text-muted-foreground hover:text-foreground",
                  )
                : "taller-tab",
            )}
          >
            <Icon
              className={cn(
                "size-3.5 shrink-0",
                active ? "text-primary" : "opacity-60",
              )}
            />
            <span className={compact ? "hidden sm:inline" : undefined}>
              {tab.label}
            </span>
            {tab.badge != null && tab.badge > 0 && (
              <span
                className={cn(
                  "tabular-nums rounded-full px-1.5 text-[9px] font-bold min-w-[1.1rem] text-center",
                  active
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </nav>
  );
}