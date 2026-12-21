"use client";

import { useEffect, useRef } from "react";

/**
 * Deposits converging into one vault.
 *
 * Streams rise from across the bottom of the viewport and bend inward to a
 * single point — the literal claim the product makes, which is easier to feel
 * than to read. Every stream is a separate customer; they all end in the same
 * place.
 *
 * Drawn on canvas rather than with SVG or DOM nodes: a few hundred moving
 * points per frame is trivial for a canvas and would be hundreds of layout-
 * inducing elements otherwise.
 */

/** Where the streams converge, as a fraction of the canvas. */
const FOCUS = { x: 0.5, y: 0.26 };

const STREAM_COUNT = 30;
const PARTICLES_PER_STREAM = 7;

interface Stream {
  /** Cubic bezier control points, in canvas fractions. */
  p0: { x: number; y: number };
  p1: { x: number; y: number };
  p2: { x: number; y: number };
  speed: number;
  /** Positions along the path, 0..1. */
  particles: number[];
  width: number;
}

function buildStreams(random: () => number): Stream[] {
  return Array.from({ length: STREAM_COUNT }, (_, i) => {
    // Spread origins across the bottom, widest at the edges so the fan reads
    // as "from everywhere" rather than a tidy comb.
    const spread = (i / (STREAM_COUNT - 1)) * 2 - 1; // -1..1
    const startX = FOCUS.x + spread * (0.75 + random() * 0.5);
    const startY = 1.0 + random() * 0.06;

    return {
      p0: { x: startX, y: startY },
      // First control keeps the stream travelling outward-and-up before it
      // turns; second pulls it sharply into the focus.
      p1: { x: startX - spread * 0.08, y: 0.78 + random() * 0.16 },
      p2: { x: FOCUS.x + spread * 0.06, y: FOCUS.y + 0.2 + random() * 0.12 },
      speed: 0.06 + random() * 0.08,
      particles: Array.from(
        { length: PARTICLES_PER_STREAM },
        (_, k) => (k / PARTICLES_PER_STREAM + random() * 0.12) % 1,
      ),
      width: 0.9 + random() * 1.1,
    };
  });
}

function pointAt(stream: Stream, t: number, w: number, h: number) {
  const u = 1 - t;
  const { p0, p1, p2 } = stream;

  // Cubic bezier with the focus as the final control point.
  const x =
    u * u * u * p0.x +
    3 * u * u * t * p1.x +
    3 * u * t * t * p2.x +
    t * t * t * FOCUS.x;
  const y =
    u * u * u * p0.y +
    3 * u * u * t * p1.y +
    3 * u * t * t * p2.y +
    t * t * t * FOCUS.y;

  return { x: x * w, y: y * h };
}

export function InflowBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    // Deterministic layout, so the fan does not reshuffle on every re-render.
    let seed = 1337;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    const streams = buildStreams(random);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    let width = 0;
    let height = 0;

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();

      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * ratio);
      canvas.height = Math.floor(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const drawPaths = () => {
      context.lineWidth = 1;
      for (const stream of streams) {
        context.beginPath();
        for (let t = 0; t <= 1.0001; t += 0.05) {
          const { x, y } = pointAt(stream, t, width, height);
          if (t === 0) context.moveTo(x, y);
          else context.lineTo(x, y);
        }
        context.strokeStyle = "rgba(74, 222, 128, 0.16)";
        context.stroke();
      }
    };

    const drawParticles = () => {
      for (const stream of streams) {
        for (const t of stream.particles) {
          const { x, y } = pointAt(stream, t, width, height);

          // Fade in from the bottom and brighten on approach, so arrival at
          // the vault reads as the event rather than the travel.
          const entry = Math.min(1, t * 5);
          const arrival = 0.45 + 0.55 * t * t;
          const alpha = entry * arrival;
          const radius = stream.width * (1 + t * 1.6);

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

      context.clearRect(0, 0, width, height);
      drawPaths();

      for (const stream of streams) {
        for (let i = 0; i < stream.particles.length; i++) {
          // Recycle rather than clamp: a stream that stops is a stream that
          // looks broken.
          stream.particles[i] = (stream.particles[i] + stream.speed * delta) % 1;
        }
      }

      drawParticles();
      frame = requestAnimationFrame(render);
    };

    const start = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(render);
    };

    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const still = () => {
      context.clearRect(0, 0, width, height);
      drawPaths();
      drawParticles();
    };

    // A background animation is never worth overriding a stated preference,
    // nor worth burning a laptop battery on a tab nobody is looking at.
    const apply = () => {
      stop();
      if (reduced.matches) still();
      else if (!document.hidden) start();
    };

    apply();
    reduced.addEventListener("change", apply);
    document.addEventListener("visibilitychange", apply);

    return () => {
      stop();
      observer.disconnect();
      reduced.removeEventListener("change", apply);
      document.removeEventListener("visibilitychange", apply);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
