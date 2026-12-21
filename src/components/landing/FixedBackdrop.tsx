"use client";

import { useEffect, useRef } from "react";

/**
 * The inflow animation, fixed behind the whole page.
 *
 * It does not scroll away — the page scrolls over it. As you leave the hero
 * the backdrop fades and blurs out, so the animation never competes with the
 * copy it sits behind, and the sections above it read as glass.
 *
 * The convergence point is measured from the vault card rather than hardcoded
 * as a fraction of the viewport: the card's offset is driven by fixed padding,
 * so a fraction would drift apart from it on tall or short screens.
 */

/** Element whose centre the streams converge on. */
export const VAULT_ANCHOR_ID = "root-vault-anchor";

/** Scroll distance over which the backdrop settles back, in px. */
const FADE_OVER = 620;

/** How far it dims. It stays clearly visible the whole way down the page —
 *  the content above it is transparent, so this is the page's background,
 *  not just the hero's. */
const MIN_OPACITY = 0.62;

/** Enough blur to keep body copy readable over it, not enough to erase it. */
const MAX_BLUR_PX = 2.5;

const STREAM_COUNT = 30;
const PARTICLES_PER_STREAM = 7;

interface Stream {
  startX: number;
  startY: number;
  c1x: number;
  c1y: number;
  c2x: number;
  c2y: number;
  speed: number;
  particles: number[];
  width: number;
}

export function FixedBackdrop() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    let seed = 1337;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    let width = 0;
    let height = 0;
    let focusX = 0;
    let focusY = 0;
    let streams: Stream[] = [];

    const measureFocus = () => {
      const anchor = document.getElementById(VAULT_ANCHOR_ID);
      if (!anchor) {
        focusX = width / 2;
        focusY = height * 0.3;
        return;
      }

      const rect = anchor.getBoundingClientRect();
      focusX = rect.left + rect.width / 2;
      // Document-relative, so an early scroll does not skew the measurement.
      focusY = rect.top + window.scrollY + rect.height * 0.62;
    };

    const build = () => {
      seed = 1337;
      streams = Array.from({ length: STREAM_COUNT }, (_, i) => {
        const spread = (i / (STREAM_COUNT - 1)) * 2 - 1;
        const startX = focusX + spread * width * (0.72 + random() * 0.5);

        return {
          startX,
          startY: height * (1.0 + random() * 0.06),
          c1x: startX - spread * width * 0.08,
          c1y: height * (0.8 + random() * 0.16),
          c2x: focusX + spread * width * 0.06,
          c2y: focusY + height * (0.2 + random() * 0.12),
          speed: 0.06 + random() * 0.08,
          particles: Array.from(
            { length: PARTICLES_PER_STREAM },
            (_, k) => (k / PARTICLES_PER_STREAM + random() * 0.12) % 1,
          ),
          width: 0.9 + random() * 1.1,
        };
      });
    };

    const pointAt = (s: Stream, t: number) => {
      const u = 1 - t;
      return {
        x:
          u * u * u * s.startX +
          3 * u * u * t * s.c1x +
          3 * u * t * t * s.c2x +
          t * t * t * focusX,
        y:
          u * u * u * s.startY +
          3 * u * u * t * s.c1y +
          3 * u * t * t * s.c2y +
          t * t * t * focusY,
      };
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      measureFocus();
      build();
    };

    const draw = () => {
      context.clearRect(0, 0, width, height);

      context.lineWidth = 1;
      context.strokeStyle = "rgba(74, 222, 128, 0.16)";
      for (const s of streams) {
        context.beginPath();
        for (let t = 0; t <= 1.0001; t += 0.05) {
          const { x, y } = pointAt(s, t);
          if (t === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.stroke();
      }

      for (const s of streams) {
        for (const t of s.particles) {
          const { x, y } = pointAt(s, t);
          const alpha = Math.min(1, t * 5) * (0.45 + 0.55 * t * t);
          const radius = s.width * (1 + t * 1.6);

          context.beginPath();
          context.arc(x, y, radius, 0, Math.PI * 2);
          context.fillStyle = `rgba(167, 243, 208, ${alpha})`;
          context.fill();

          if (t > 0.55) {
            context.beginPath();
            context.arc(x, y, radius * 3.4, 0, Math.PI * 2);
            context.fillStyle = `rgba(74, 222, 128, ${(t - 0.55) * 0.22})`;
            context.fill();
          }
        }
      }
    };

    let frame = 0;
    let last = performance.now();

    const render = (now: number) => {
      const delta = Math.min((now - last) / 1000, 0.05);
      last = now;

      for (const s of streams) {
        for (let i = 0; i < s.particles.length; i++) {
          s.particles[i] = (s.particles[i] + s.speed * delta) % 1;
        }
      }

      draw();
      frame = requestAnimationFrame(render);
    };

    // --- scroll response ---------------------------------------------------

    let scrollQueued = false;

    const applyScroll = () => {
      scrollQueued = false;
      const progress = Math.min(1, window.scrollY / FADE_OVER);

      wrap.style.opacity = String(1 - progress * (1 - MIN_OPACITY));
      wrap.style.filter = `blur(${(progress * MAX_BLUR_PX).toFixed(2)}px)`;
      // A touch of drift, so the backdrop feels behind the page rather than
      // painted onto it.
      wrap.style.transform = `translate3d(0, ${(progress * -18).toFixed(1)}px, 0)`;
    };

    const onScroll = () => {
      if (scrollQueued) return;
      scrollQueued = true;
      requestAnimationFrame(applyScroll);
    };

    // --- lifecycle ---------------------------------------------------------

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const apply = () => {
      stop();
      if (reduced.matches) draw();
      else if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(render);
      }
    };

    resize();
    applyScroll();
    apply();

    window.addEventListener("resize", resize);
    window.addEventListener("scroll", onScroll, { passive: true });
    reduced.addEventListener("change", apply);
    document.addEventListener("visibilitychange", apply);

    return () => {
      stop();
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
      reduced.removeEventListener("change", apply);
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  // z-0, not -z-10: a negative index puts the canvas behind the opaque body
  // background, which hides it entirely. Page content sits at z-10 instead.
  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 will-change-[opacity,filter,transform]"
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      {/* Grounds the fan into the page rather than letting it stop mid-air. */}
      <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-b from-transparent to-bg" />
    </div>
  );
}
