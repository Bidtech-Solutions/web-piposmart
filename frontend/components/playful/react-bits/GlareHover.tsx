"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";

function smoothstepBand(pos: number, center: number, width: number) {
  const dist = Math.abs(pos - center);
  if (dist >= width) return 0;
  const t = 1 - dist / width;
  return t * t * t * (t * (t * 6 - 15) + 10);
}

const PROFILES = {
  streak: (x: number, soft: number) =>
    smoothstepBand(x, 0.5, 0.06 + 0.16 * soft) + 0.32 * smoothstepBand(x, 0.5, 0.5),
  twin: (x: number, soft: number) =>
    smoothstepBand(x, 0.36, 0.08 + 0.18 * soft) +
    0.85 * smoothstepBand(x, 0.7, 0.03 + 0.06 * soft) +
    0.26 * smoothstepBand(x, 0.5, 0.5),
  sheen: (x: number, soft: number) =>
    0.55 * smoothstepBand(x, 0.5, 0.25 + 0.25 * soft) + 0.3 * smoothstepBand(x, 0.5, 0.5),
};

function buildGlareGradient(color: string, opacity: number, variant: "streak" | "twin" | "sheen", softness: number) {
  const fn = PROFILES[variant] ?? PROFILES.streak;
  const stops = Array.from({ length: 33 }, (_, i) => {
    const t = i / 32;
    const pct = Math.round(Math.min(1, fn(t, softness) * opacity) * 1000) / 10;
    return `color-mix(in srgb, ${color} ${pct}%, transparent) ${(t * 100).toFixed(1)}%`;
  });
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

export type GlareHoverProps = {
  width?: string;
  height?: string;
  background?: string;
  borderRadius?: string;
  borderColor?: string;
  children: ReactNode;
  glareColor?: string;
  glareOpacity?: number;
  glareAngle?: number;
  glareSize?: number;
  softness?: number;
  variant?: "streak" | "twin" | "sheen";
  blendMode?: CSSProperties["mixBlendMode"];
  rimGlint?: boolean;
  mode?: "hover" | "follow" | "click" | "loop";
  transitionDuration?: number;
  interval?: number;
  playOnce?: boolean;
  intro?: boolean;
  className?: string;
  style?: CSSProperties;
};

export default function GlareHover({
  width = "auto",
  height = "auto",
  background = "transparent",
  borderRadius = "10px",
  borderColor = "transparent",
  children,
  glareColor = "#ffffff",
  glareOpacity = 0.5,
  glareAngle = -45,
  glareSize = 30,
  softness = 0.6,
  variant = "streak",
  blendMode = "screen",
  rimGlint = true,
  mode = "hover",
  transitionDuration = 650,
  interval = 3,
  playOnce = false,
  intro = false,
  className = "",
  style = {},
}: GlareHoverProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLSpanElement>(null);
  const bandRef = useRef<HTMLSpanElement>(null);
  const rimRef = useRef<HTMLSpanElement>(null);
  const introDone = useRef(false);
  const configRef = useRef({ glareAngle, glareSize, transitionDuration, interval, playOnce, intro });
  useEffect(() => {
    configRef.current = { glareAngle, glareSize, transitionDuration, interval, playOnce, intro };
  });
  const measureRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const glare = glareRef.current;
    if (!root || !glare) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const geom = { band: 0, reach: 0, ux: 0, uy: -1, angle: 0 };
    const state = {
      pos: 0,
      velocity: 0,
      target: 0,
      presence: mode === "follow" ? 0 : 1,
      presenceTarget: mode === "follow" ? 0 : 1,
      sweep: null as { from: number; to: number; start: number; duration: number } | null,
      visible: true,
    };
    let rafId = 0;
    let lastTime = 0;
    let loopTimer = 0;

    const getBands = () => [bandRef.current, rimRef.current].filter((el): el is HTMLSpanElement => Boolean(el));

    const applyTransform = () => {
      const tf = `translate(-50%, -50%) rotate(${geom.angle - 90}deg) translateX(${state.pos.toFixed(2)}px)`;
      for (const b of getBands()) b.style.transform = tf;
      glare.style.opacity = state.presence.toFixed(3);
    };

    const measure = () => {
      const { glareAngle: ang, glareSize: sz } = configRef.current;
      const w = root.clientWidth;
      const h = root.clientHeight;
      const rad = (ang * Math.PI) / 180;
      const ux = Math.sin(rad);
      const uy = -Math.cos(rad);
      const diag = Math.hypot(w, h);
      const band = Math.max(8, (diag * sz) / 100);
      const reach = (Math.abs(w * ux) + Math.abs(h * uy)) / 2 + band / 2 + 2;
      Object.assign(geom, { band, reach, ux, uy, angle: ang });
      for (const b of getBands()) {
        b.style.width = `${band}px`;
        b.style.height = `${diag + band}px`;
      }
      if (!state.sweep && mode !== "follow") {
        state.pos = state.pos > 0 ? reach : -reach;
      }
      applyTransform();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000 || 0);
      lastTime = now;
      let active = false;

      if (state.sweep) {
        const s = state.sweep;
        const p = Math.min(1, (now - s.start) / s.duration);
        const eased = (1 - Math.cos(Math.PI * p)) / 2;
        state.pos = s.from + (s.to - s.from) * eased;
        if (p < 1) active = true;
        else state.sweep = null;
      } else if (mode === "follow") {
        const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
        const stepDt = dt / steps;
        for (let i = 0; i < steps; i++) {
          state.velocity += (170 * (state.target - state.pos) - 24 * state.velocity) * stepDt;
          state.pos += state.velocity * stepDt;
        }
        const tau = state.presenceTarget > state.presence ? 0.18 : 0.4;
        state.presence += (state.presenceTarget - state.presence) * (1 - Math.exp(-dt / tau));
        active =
          Math.abs(state.target - state.pos) > 0.05 ||
          Math.abs(state.velocity) > 0.05 ||
          Math.abs(state.presenceTarget - state.presence) > 0.002;
        if (!active) state.presence = state.presenceTarget;
      }

      applyTransform();
      rafId = active ? requestAnimationFrame(tick) : 0;
    };

    const wake = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const launchSweep = (dir: number) => {
      if (reduce || !geom.reach) return;
      const to = dir * geom.reach;
      const from = state.sweep || Math.abs(state.pos) < geom.reach ? state.pos : -to;
      if (from === to) return;
      const ratio = Math.abs(to - from) / (2 * geom.reach);
      state.sweep = {
        from,
        to,
        start: performance.now(),
        duration: Math.max(120, configRef.current.transitionDuration * ratio),
      };
      wake();
    };

    const projAlongAxis = (e: PointerEvent) => {
      const rect = root.getBoundingClientRect();
      return (e.clientX - (rect.left + rect.width / 2)) * geom.ux + (e.clientY - (rect.top + rect.height / 2)) * geom.uy;
    };

    const onEnter = (e: PointerEvent) => {
      if (mode === "hover") launchSweep(projAlongAxis(e) > 0 ? -1 : 1);
      if (mode === "follow") {
        if (state.presence < 0.02) {
          state.pos = Math.max(-geom.reach, Math.min(geom.reach, projAlongAxis(e)));
          state.velocity = 0;
        }
        state.presenceTarget = reduce ? 0 : 1;
        state.target = Math.max(-geom.reach, Math.min(geom.reach, projAlongAxis(e)));
        wake();
      }
    };

    const onMove = (e: PointerEvent) => {
      if (mode === "follow") {
        state.target = Math.max(-geom.reach, Math.min(geom.reach, projAlongAxis(e)));
        wake();
      }
    };

    const onLeave = (e: PointerEvent) => {
      if (mode === "hover" && !configRef.current.playOnce) launchSweep(projAlongAxis(e) > 0 ? 1 : -1);
      if (mode === "follow") {
        state.presenceTarget = 0;
        wake();
      }
    };

    const onDown = (e: PointerEvent) => {
      if (mode === "click") launchSweep(projAlongAxis(e) > 0 ? -1 : 1);
    };

    const onFocusIn = (e: FocusEvent) => {
      if (mode !== "follow" && e.target instanceof Element && e.target.matches(":focus-visible")) launchSweep(1);
    };

    const scheduleLoop = () => {
      window.clearTimeout(loopTimer);
      if (mode !== "loop" || reduce) return;
      loopTimer = window.setTimeout(() => {
        if (state.visible && !document.hidden) launchSweep(1);
        scheduleLoop();
      }, Math.max(0.5, configRef.current.interval) * 1000);
    };

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("pointerdown", onDown);
    root.addEventListener("focusin", onFocusIn);

    const ro = new ResizeObserver(measure);
    ro.observe(root);
    const io = new IntersectionObserver(
      ([entry]) => {
        state.visible = entry.isIntersecting;
        if (entry.isIntersecting && configRef.current.intro && !introDone.current) {
          introDone.current = true;
          launchSweep(1);
        }
      },
      { threshold: 0.4 },
    );
    io.observe(root);

    state.pos = -1e4;
    measure();
    scheduleLoop();
    measureRef.current = measure;

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(loopTimer);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("pointerdown", onDown);
      root.removeEventListener("focusin", onFocusIn);
      measureRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    measureRef.current?.();
  }, [glareAngle, glareSize, rimGlint]);

  const glareGrad = buildGlareGradient(glareColor, glareOpacity, variant, softness);
  const rimGrad = buildGlareGradient(glareColor, Math.min(1, glareOpacity * 1.8), variant, softness);

  return (
    <div
      ref={rootRef}
      className={`glare-hover ${className}`.trim()}
      style={
        {
          "--gh-width": width,
          "--gh-height": height,
          "--gh-bg": background,
          "--gh-br": borderRadius,
          "--gh-border": borderColor,
          "--gh-glare": glareGrad,
          "--gh-rim": rimGrad,
          "--gh-blend": blendMode,
          ...style,
        } as CSSProperties
      }
    >
      {children}
      <span ref={glareRef} className="glare-hover__glare" aria-hidden="true">
        <span ref={bandRef} className="glare-hover__band" />
        {rimGlint && (
          <span className="glare-hover__rim">
            <span ref={rimRef} className="glare-hover__band glare-hover__band--rim" />
          </span>
        )}
      </span>
    </div>
  );
}
