"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { useIsMutating } from "@tanstack/react-query";
import { BrandLoadingOverlay } from "@/components/login/login-brand-spinner";

const PendingHrefContext = createContext<string | null>(null);
const ActionLoaderContext = createContext<{
  startActionLoader: (label?: string) => () => void;
}>({
  startActionLoader: () => () => {},
});

/** Ruta a la que el usuario acaba de navegar, mientras aún se está cargando. */
export function usePendingHref() {
  return useContext(PendingHrefContext);
}

/** Permite mostrar el spinner oficial de la marca durante acciones asíncronas fuera de React Query. */
export function useActionLoader() {
  return useContext(ActionLoaderContext);
}

function internalHref(target: EventTarget | null): string | null {
  const anchor = (target as HTMLElement | null)?.closest?.("a");
  if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return null;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return null;
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return null;
    return url.pathname;
  } catch {
    return null;
  }
}

export function NavigationProgress({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const isMutating = useIsMutating();
  const [pending, setPending] = useState<string | null>(null);
  const [showRouteOverlay, setShowRouteOverlay] = useState(false);
  const [actionOverlayLabel, setActionOverlayLabel] = useState<string | null>(null);
  const [actionCount, setActionCount] = useState(0);
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const overlayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const startActionLoader = useCallback((label = "Procesando…") => {
    setActionCount((c) => c + 1);
    setActionOverlayLabel(label);
    return () => {
      setActionCount((c) => {
        const next = Math.max(0, c - 1);
        if (next === 0) setActionOverlayLabel(null);
        return next;
      });
    };
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const next = internalHref(e.target);
      if (!next || next === window.location.pathname) return;
      setPending(next);
      setVisible(true);
      setProgress(15);
      setShowRouteOverlay(true);
      if (timer.current) clearInterval(timer.current);
      timer.current = setInterval(() => {
        setProgress((p) => (p < 85 ? p + (90 - p) * 0.08 : p));
      }, 120);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  useEffect(() => {
    if (timer.current) clearInterval(timer.current);
    if (overlayTimer.current) clearTimeout(overlayTimer.current);
    const startT = setTimeout(() => {
      setPending(null);
      setProgress((p) => (p > 0 ? 100 : 0));
    }, 0);
    const t = setTimeout(() => {
      setShowRouteOverlay(false);
      setVisible(false);
      setProgress(0);
    }, 350);
    return () => {
      clearTimeout(startT);
      clearTimeout(t);
    };
  }, [pathname]);

  useEffect(() => {
    if (!showRouteOverlay) return;
    const watchdog = setTimeout(() => {
      setShowRouteOverlay(false);
      setVisible(false);
      setProgress(0);
      setPending(null);
      if (timer.current) clearInterval(timer.current);
    }, 20_000);
    return () => clearTimeout(watchdog);
  }, [showRouteOverlay]);

  const showGlobalOverlay = showRouteOverlay || isMutating > 0 || actionCount > 0;
  const overlayLabel =
    actionOverlayLabel ??
    (isMutating > 0 ? "Procesando operación…" : pending ? "Cargando vista…" : undefined);

  return (
    <PendingHrefContext.Provider value={pending}>
      <ActionLoaderContext.Provider value={{ startActionLoader }}>
        <div
          aria-hidden
          className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[2.5px] print:hidden"
          style={{ opacity: visible ? 1 : 0, transition: "opacity 200ms ease" }}
        >
          <div
            className="h-full bg-gradient-to-r from-primary via-[#ff4d55] to-foreground shadow-[0_0_12px_var(--primary)] transition-all"
            style={{ width: `${progress}%`, transition: "width 200ms ease-out" }}
          />
        </div>
        <BrandLoadingOverlay show={showGlobalOverlay} label={overlayLabel} />
        {children}
      </ActionLoaderContext.Provider>
    </PendingHrefContext.Provider>
  );
}
