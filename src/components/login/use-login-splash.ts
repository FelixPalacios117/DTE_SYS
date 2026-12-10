"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Tiempo mínimo para apreciar el spinner del nombre del taller (ms). */
export const LOGIN_SPLASH_MIN_MS = 2_900;
/** Tras login exitoso, mantener el splash un poco más (ms). */
export const LOGIN_SPLASH_AFTER_AUTH_MS = 1_600;

export function useLoginSplash(initialMinMs = LOGIN_SPLASH_MIN_MS) {
  const deadlineRef = useRef<number | null>(null);
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const schedule = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (deadlineRef.current === null) {
      deadlineRef.current = Date.now() + initialMinMs;
    }
    const remaining = deadlineRef.current - Date.now();
    if (remaining <= 0) {
      setVisible(false);
      return;
    }
    setVisible(true);
    timerRef.current = setTimeout(() => setVisible(false), remaining);
  }, []);

  useEffect(() => {
    const t = setTimeout(schedule, 0);
    return () => {
      clearTimeout(t);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [schedule]);

  const extendSplash = useCallback(
    (extraMs = LOGIN_SPLASH_AFTER_AUTH_MS) => {
      deadlineRef.current = Math.max(
        deadlineRef.current ?? Date.now(),
        Date.now() + extraMs,
      );
      schedule();
    },
    [schedule],
  );

  return { splashVisible: visible, extendSplash };
}