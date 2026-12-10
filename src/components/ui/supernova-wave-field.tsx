"use client";

import { useEffect, useRef } from "react";

interface SupernovaWaveFieldProps {
  className?: string;
  density?: number;
  /** Menos partículas, sin interacción con el mouse — mejor para splash con spinner animado. */
  performance?: "default" | "lite";
}

interface Particle {
  x: number;
  yBase: number;
  speedX: number;
  waveFreq: number;
  waveAmp: number;
  waveSpeed: number;
  phase: number;
  size: number;
  alphaBase: number;
  pulseSpeed: number;
  isRed: boolean;
  isRuby?: boolean;
}

/**
 * SupernovaWaveField
 * Full-screen cosmic stardust & harmonic particle wave system.
 * Covers 100% of the viewport (top to bottom, left to right).
 * Features real-time fluid mouse repulsion across the entire screen.
 */
export function SupernovaWaveField({
  className = "",
  density = 1,
  performance = "default",
}: SupernovaWaveFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let animId = 0;
    let isVisible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, performance === "lite" ? 1.25 : 2);
    const lite = performance === "lite";

    // Mouse cursor tracking with smooth lerp
    const mouse = { x: -9999, y: -9999 };
    const smoothMouse = { x: -9999, y: -9999 };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      if (smoothMouse.x < -999) {
        smoothMouse.x = mouse.x;
        smoothMouse.y = mouse.y;
      }
    };

    const handlePointerLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    let particles: Particle[] = [];
    let lastWidth = -1;
    let lastHeight = -1;
    let lastTime = 0;

    function resize() {
      if (!canvas || !ctx) return;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (width === lastWidth && height === lastHeight) return;
      lastWidth = width;
      lastHeight = height;

      // Full-screen coverage: count scaled to viewport area
      const areaFactor = (width * height) / 1750;
      const count = lite
        ? Math.min(220, Math.max(90, Math.round(areaFactor * density * 0.55)))
        : Math.min(1100, Math.max(450, Math.round(areaFactor * density)));

      particles = Array.from({ length: count }, () => {
        const rand = Math.random();
        // 42% red, 18% rose/ruby, 40% diamond white
        const isRed = rand < 0.42;
        const isRuby = !isRed && rand < 0.60;
        const isProminent = Math.random() > 0.82;

        return {
          x: Math.random() * width,
          yBase: Math.random() * height, // Spans 100% of the screen height
          speedX: 0.12 + 0.38 * Math.random(),
          waveFreq: 0.002 + 0.0035 * Math.random(),
          waveAmp: 12 + 28 * Math.random(),
          waveSpeed: 0.0003 + 0.0005 * Math.random(),
          phase: Math.random() * Math.PI * 2,
          size: isProminent ? (Math.random() > 0.5 ? 2.5 : 1.9) : 1.25,
          alphaBase: isProminent ? 0.65 + 0.35 * Math.random() : 0.28 + 0.55 * Math.random(),
          pulseSpeed: 1.0 + 2.5 * Math.random(),
          isRed,
          isRuby,
        };
      });
    }

    function render(time: number) {
      if (!ctx) return;
      lastTime = time;
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse position with spring damping
      smoothMouse.x += (mouse.x - smoothMouse.x) * 0.09;
      smoothMouse.y += (mouse.y - smoothMouse.y) * 0.09;

      const isDark = document.documentElement.classList.contains("dark");
      const timeFactor = prefersReducedMotion ? 0 : time;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReducedMotion) {
          p.x += p.speedX;
        }
        if (p.x > width + 10) {
          p.x = -10;
          p.yBase = Math.random() * height;
        }

        // Undulating wave equation across full vertical screen
        let currentY =
          p.yBase +
          Math.sin(p.x * p.waveFreq + timeFactor * p.waveSpeed + p.phase) * p.waveAmp +
          Math.cos(p.x * 0.006 - timeFactor * 0.0002) * 6;

        // Wrap-around vertical bounds with smooth transition
        if (currentY < 0) currentY += height;
        if (currentY > height) currentY -= height;

        // Interactive mouse magnetic repulsion (145px active radius, ~48px dynamic force)
        let drawX = p.x;
        let drawY = currentY;

        const dx = drawX - smoothMouse.x;
        const dy = drawY - smoothMouse.y;
        const distSq = dx * dx + dy * dy;

        if (!lite && distSq < 21025) {
          const dist = Math.sqrt(distSq) || 1;
          const force = (1 - dist / 145) ** 2 * 48;
          drawX += (dx / dist) * force;
          drawY += (dy / dist) * force;
        }

        // Soft natural alpha breathing
        const alpha = Math.min(
          1,
          p.alphaBase * (0.8 + 0.2 * Math.sin(timeFactor * 0.002 * p.pulseSpeed + p.phase))
        );

        if (isDark) {
          ctx.fillStyle = p.isRed
            ? `rgba(239, 68, 68, ${alpha.toFixed(3)})`
            : p.isRuby
              ? `rgba(244, 63, 94, ${(alpha * 0.9).toFixed(3)})`
              : `rgba(255, 255, 255, ${alpha.toFixed(3)})`;

          if (p.size > 1.8) {
            // Soft circular stardust for prominent particles
            ctx.beginPath();
            ctx.arc(drawX, drawY, p.size * 0.7, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Sharp pixel stardust for crisp background texture
            ctx.fillRect(drawX, drawY, p.size, p.size);
          }
        } else {
          // Light mode: Luminous ruby crystals and soft pearl stardust (smooth circular dots, zero black soot)
          ctx.fillStyle = p.isRed
            ? `rgba(239, 68, 68, ${(alpha * 0.7).toFixed(3)})`
            : p.isRuby
              ? `rgba(244, 63, 94, ${(alpha * 0.6).toFixed(3)})`
              : `rgba(180, 185, 195, ${(alpha * 0.4).toFixed(3)})`;

          ctx.beginPath();
          ctx.arc(drawX, drawY, Math.max(0.8, p.size * 0.65), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function loop(time: number) {
      render(time);
      if (!prefersReducedMotion && isVisible) {
        animId = requestAnimationFrame(loop);
      }
    }

    resize();
    loop(0);

    const resizeObserver = new ResizeObserver(() => {
      resize();
      render(lastTime);
    });
    resizeObserver.observe(canvas);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      cancelAnimationFrame(animId);
      if (isVisible && !prefersReducedMotion) {
        animId = requestAnimationFrame(loop);
      }
    });
    intersectionObserver.observe(canvas);

    if (!prefersReducedMotion && !lite) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    }

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("pointermove", handlePointerMove);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [density, performance]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 size-full ${className}`}
    />
  );
}
