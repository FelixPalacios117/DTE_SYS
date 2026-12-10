"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className = "",
  variant = "icon",
  size = "md",
}: {
  className?: string;
  variant?: "pill" | "icon" | "segmented" | "sidebar";
  size?: "sm" | "md" | "lg";
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const sizeClass =
    size === "sm"
      ? "size-8 rounded-lg"
      : size === "lg"
        ? "size-10 rounded-xl"
        : "size-9 rounded-lg";

  if (!mounted) {
    return (
      <div
        className={cn("border border-border bg-muted/50 opacity-60", sizeClass, className)}
        aria-hidden
      />
    );
  }

  const isDark = resolvedTheme === "dark";

  const activeBtn =
    "bg-card text-foreground shadow-sm ring-1 ring-border/80";
  const idleBtn =
    "text-muted-foreground hover:text-foreground hover:bg-muted/40";

  if (variant === "pill" || variant === "segmented" || variant === "sidebar") {
    const isSm = size === "sm" || variant === "sidebar";
    const isSidebar = variant === "sidebar";

    return (
      <div
        className={cn(
          "sidebar-theme-seg inline-flex w-full items-stretch gap-0.5 rounded-lg border border-border/70 bg-muted/35 p-0.5",
          isSidebar && "sidebar-theme-seg--dock",
          className,
        )}
        role="group"
        aria-label="Tema de la aplicación"
      >
        <button
          type="button"
          onClick={() => setTheme("light")}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md font-semibold transition-all cursor-pointer",
            isSm ? "px-2 py-1.5 text-[10.5px]" : "px-2.5 py-1.5 text-xs",
            !isDark ? activeBtn : idleBtn,
          )}
          aria-pressed={!isDark}
          title="Modo claro"
        >
          <Sun className={cn("size-3.5 shrink-0", !isDark && "text-amber-500")} />
          <span className={cn(isSidebar ? "truncate" : undefined)}>Claro</span>
        </button>
        <button
          type="button"
          onClick={() => setTheme("dark")}
          className={cn(
            "flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-md font-semibold transition-all cursor-pointer",
            isSm ? "px-2 py-1.5 text-[10.5px]" : "px-2.5 py-1.5 text-xs",
            isDark ? activeBtn : idleBtn,
          )}
          aria-pressed={isDark}
          title="Modo oscuro"
        >
          <Moon className={cn("size-3.5 shrink-0", isDark && "text-sky-400")} />
          <span className={cn(isSidebar ? "truncate" : undefined)}>Oscuro</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      title={isDark ? "Modo claro" : "Modo oscuro"}
      aria-label={isDark ? "Modo claro" : "Modo oscuro"}
      className={cn(
        "flex items-center justify-center border border-border bg-card text-foreground transition-all active:scale-95 cursor-pointer",
        "hover:border-primary/40 hover:bg-accent hover:text-primary",
        sizeClass,
        className,
      )}
    >
      {isDark ? (
        <Sun className="size-4 text-amber-400" />
      ) : (
        <Moon className="size-4 text-foreground" />
      )}
    </button>
  );
}