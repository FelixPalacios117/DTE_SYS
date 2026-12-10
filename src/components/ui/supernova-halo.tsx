"use client";

import { useEffect, useRef } from "react";

interface SupernovaHaloProps {
  className?: string;
  interactive?: boolean;
  particleCount?: number;
  intensity?: number;
}

interface Particle {
  x: number;
  y: number;
  px: number;
  py: number;
  angle: number;
  radius: number;
  velocity: number;
  life: number;
  maxLife: number;
  size: number;
  isRed: boolean;
  isStreak: boolean;
  opacity: number;
}

export function SupernovaHalo({
  className = "",
  interactive = true,
  particleCount = 120,
  intensity = 1,
}: SupernovaHaloProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;

    // Center position of the Supernova (directly behind the centered card/headline)
    let centerX = 0;
    let centerY = 0;
    let targetX = 0;
    let targetY = 0;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const defaultX = width >= 1024 ? width * 0.35 : width * 0.5;
      const defaultY = height * 0.46;

      if (centerX === 0 && centerY === 0) {
        centerX = defaultX;
        centerY = defaultY;
        targetX = defaultX;
        targetY = defaultY;
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    // Particle system pool
    const particles: Particle[] = [];
    const maxParticles = prefersReducedMotion ? 20 : particleCount;

    const spawnParticle = (p?: Particle): Particle => {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 26 + Math.random() * 70;
      const maxLife = 2.0 + Math.random() * 3.0;
      const isRed = Math.random() > 0.35; // 65% racing red, 35% diamond white
      const isStreak = Math.random() > 0.45; // 55% streak with velocity tail

      const startRadius = 8 + Math.random() * 28;
      const initialX = centerX + Math.cos(angle) * startRadius;
      const initialY = centerY + Math.sin(angle) * startRadius;

      if (p) {
        p.angle = angle;
        p.radius = startRadius;
        p.x = initialX;
        p.y = initialY;
        p.px = initialX;
        p.py = initialY;
        p.velocity = velocity;
        p.life = 0;
        p.maxLife = maxLife;
        p.size = (0.75 + Math.random() * 1.5) * dpr;
        p.isRed = isRed;
        p.isStreak = isStreak;
        p.opacity = 0.4 + Math.random() * 0.6;
        return p;
      }

      const scatteredRadius = 8 + Math.random() * (Math.max(width, height) * 0.48);
      const randX = centerX + Math.cos(angle) * scatteredRadius;
      const randY = centerY + Math.sin(angle) * scatteredRadius;

      return {
        angle,
        radius: scatteredRadius,
        x: randX,
        y: randY,
        px: randX,
        py: randY,
        velocity,
        life: Math.random() * maxLife,
        maxLife,
        size: (0.75 + Math.random() * 1.5) * dpr,
        isRed,
        isStreak,
        opacity: 0.4 + Math.random() * 0.6,
      };
    };

    for (let i = 0; i < maxParticles; i++) {
      particles.push(spawnParticle());
    }

    // Interactive pointer movement with fluid constrained inertia
    const handlePointerMove = (e: PointerEvent) => {
      if (!interactive || prefersReducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;

      const baseX = width >= 1024 ? width * 0.35 : width * 0.5;
      const baseY = height * 0.46;

      const dx = (clientX - baseX) * 0.14;
      const dy = (clientY - baseY) * 0.14;

      targetX = baseX + Math.max(-100, Math.min(100, dx));
      targetY = baseY + Math.max(-75, Math.min(75, dy));
    };

    if (interactive) {
      window.addEventListener("pointermove", handlePointerMove, { passive: true });
    }

    let animationFrameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      // Smooth lerp center position towards cursor target
      centerX += (targetX - centerX) * Math.min(1, dt * 3.2);
      centerY += (targetY - centerY) * Math.min(1, dt * 3.2);

      const isDark = document.documentElement.classList.contains("dark");
      ctx.clearRect(0, 0, width, height);

      // ── LAYER 1: Deep Cosmic Atmosphere / Vast Ambient Nebula Glow ──
      const maxDim = Math.max(width, height);
      const ambientRadius = maxDim * 0.65;
      const ambientGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        ambientRadius
      );

      if (isDark) {
        ambientGrad.addColorStop(0, `rgba(220, 38, 38, ${0.18 * intensity})`);
        ambientGrad.addColorStop(0.35, `rgba(185, 28, 28, ${0.08 * intensity})`);
        ambientGrad.addColorStop(0.7, `rgba(127, 29, 29, ${0.03 * intensity})`);
        ambientGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      } else {
        ambientGrad.addColorStop(0, `rgba(239, 68, 68, ${0.14 * intensity})`);
        ambientGrad.addColorStop(0.4, `rgba(220, 38, 38, ${0.06 * intensity})`);
        ambientGrad.addColorStop(0.8, `rgba(239, 68, 68, ${0.015 * intensity})`);
        ambientGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      }

      ctx.fillStyle = ambientGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, ambientRadius, 0, Math.PI * 2);
      ctx.fill();

      // ── LAYER 2: Rotational Volumetric Light Rays (Laser Streaks) ─────
      if (!prefersReducedMotion) {
        ctx.save();
        ctx.translate(centerX, centerY);
        const rayCount = 6;
        const rayLength = maxDim * 0.58;
        const baseAngle = elapsed * 0.04;

        for (let r = 0; r < rayCount; r++) {
          const rayAngle = baseAngle + (r * Math.PI * 2) / rayCount;
          const rayWidth = 0.11 + Math.sin(elapsed * 0.8 + r) * 0.03;

          const rayGrad = ctx.createRadialGradient(0, 0, 10, 0, 0, rayLength);
          if (isDark) {
            rayGrad.addColorStop(0, `rgba(255, 255, 255, ${0.22 * intensity})`);
            rayGrad.addColorStop(0.18, `rgba(239, 68, 68, ${0.14 * intensity})`);
            rayGrad.addColorStop(0.55, `rgba(220, 38, 38, ${0.035 * intensity})`);
            rayGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
          } else {
            rayGrad.addColorStop(0, `rgba(239, 68, 68, ${0.1 * intensity})`);
            rayGrad.addColorStop(0.3, `rgba(220, 38, 38, ${0.04 * intensity})`);
            rayGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          }

          ctx.fillStyle = rayGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, rayLength, rayAngle - rayWidth, rayAngle + rayWidth);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // ── LAYER 3: Tilted Accretion Disk / Orbital Cosmic Rings ─────────
      const diskRadiusX = Math.min(width, height) * 0.38;
      const diskRadiusY = diskRadiusX * 0.35;
      const diskTilt = -0.32; // -18 degrees diagonal tilt (matches sports car line)

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(diskTilt);

      // Primary luminous ring
      ctx.beginPath();
      ctx.ellipse(0, 0, diskRadiusX, diskRadiusY, 0, 0, Math.PI * 2);
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = isDark
        ? `rgba(239, 68, 68, ${0.28 * intensity})`
        : `rgba(220, 38, 38, ${0.16 * intensity})`;
      ctx.stroke();

      // Outer ripple ring
      ctx.beginPath();
      ctx.ellipse(0, 0, diskRadiusX * 1.35, diskRadiusY * 1.35, 0, 0, Math.PI * 2);
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = isDark
        ? `rgba(239, 68, 68, ${0.14 * intensity})`
        : `rgba(220, 38, 38, ${0.08 * intensity})`;
      ctx.stroke();
      ctx.restore();

      // ── LAYER 4: Pulsating Supernova Halo Core (Knot Supernova style) ─
      const pulseSpeed = 1.8;
      const pulse = Math.sin(elapsed * pulseSpeed);
      const pulseSecondary = Math.sin(elapsed * 3.4 + 1);

      const baseCoreRadius = Math.min(width, height) * 0.32;
      const coreRadius = Math.max(
        120,
        baseCoreRadius * (1 + pulse * 0.08 + pulseSecondary * 0.025)
      );

      const coreGrad = ctx.createRadialGradient(
        centerX,
        centerY,
        0,
        centerX,
        centerY,
        coreRadius
      );

      if (isDark) {
        // High-tech supernova: Pure white incandescent core -> laser red -> crimson void
        coreGrad.addColorStop(0, `rgba(255, 255, 255, ${0.98 * intensity})`);
        coreGrad.addColorStop(0.06, `rgba(255, 140, 140, ${0.9 * intensity})`);
        coreGrad.addColorStop(0.18, `rgba(239, 68, 68, ${0.78 * intensity})`);
        coreGrad.addColorStop(0.42, `rgba(220, 38, 38, ${0.34 * intensity})`);
        coreGrad.addColorStop(0.72, `rgba(185, 28, 28, ${0.09 * intensity})`);
        coreGrad.addColorStop(1, "rgba(220, 38, 38, 0)");
      } else {
        // Satin crimson aurora for light mode
        coreGrad.addColorStop(0, `rgba(239, 68, 68, ${0.48 * intensity})`);
        coreGrad.addColorStop(0.14, `rgba(220, 38, 38, ${0.34 * intensity})`);
        coreGrad.addColorStop(0.42, `rgba(239, 68, 68, ${0.16 * intensity})`);
        coreGrad.addColorStop(0.75, `rgba(220, 38, 38, ${0.05 * intensity})`);
        coreGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
      }

      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, coreRadius, 0, Math.PI * 2);
      ctx.fill();

      // ── LAYER 5: Radiating Velocity Sparks & Stardust Particles ──────
      if (!prefersReducedMotion) {
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.life += dt;
          p.radius += p.velocity * dt;
          p.velocity *= 0.993; // slight cosmic drag

          p.px = p.x;
          p.py = p.y;
          p.x = centerX + Math.cos(p.angle) * p.radius;
          p.y = centerY + Math.sin(p.angle) * p.radius;

          if (p.life >= p.maxLife || p.radius > maxDim * 0.6) {
            spawnParticle(p);
            continue;
          }

          if (p.x < -30 || p.x > width + 30 || p.y < -30 || p.y > height + 30) {
            spawnParticle(p);
            continue;
          }

          const progress = p.life / p.maxLife;
          const fade = Math.sin(progress * Math.PI);
          const alpha = p.opacity * fade * intensity;

          if (p.isStreak && p.velocity > 35) {
            // Velocity light streak (Knot Supernova style)
            ctx.beginPath();
            ctx.moveTo(p.px, p.py);
            ctx.lineTo(p.x, p.y);
            ctx.lineWidth = p.size;
            ctx.lineCap = "round";

            if (isDark) {
              ctx.strokeStyle = p.isRed
                ? `rgba(239, 68, 68, ${alpha.toFixed(3)})`
                : `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
            } else {
              ctx.strokeStyle = p.isRed
                ? `rgba(220, 38, 38, ${(alpha * 0.75).toFixed(3)})`
                : `rgba(185, 28, 28, ${(alpha * 0.55).toFixed(3)})`;
            }
            ctx.stroke();
          } else {
            // Emitting Stardust Orb
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size * (0.8 + fade * 0.4), 0, Math.PI * 2);

            if (isDark) {
              ctx.fillStyle = p.isRed
                ? `rgba(239, 68, 68, ${alpha.toFixed(3)})`
                : `rgba(255, 255, 255, ${(alpha * 0.95).toFixed(3)})`;
            } else {
              ctx.fillStyle = p.isRed
                ? `rgba(220, 38, 38, ${(alpha * 0.75).toFixed(3)})`
                : `rgba(185, 28, 28, ${(alpha * 0.55).toFixed(3)})`;
            }
            ctx.fill();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (interactive) {
        window.removeEventListener("pointermove", handlePointerMove);
      }
    };
  }, [interactive, particleCount, intensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full ${className}`}
    />
  );
}
