"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { useEffect, useRef } from "react";

const THEMES = {
  dark: {
    surface: "#111111",
    border: "rgba(255, 255, 255, 0.08)",
    shadow: "0 24px 48px -24px rgba(0, 0, 0, 0.6)",
    light: "#ffffff",
    fill: 1,
    edge: 1,
  },
  light: {
    surface: "#ffffff",
    border: "rgba(24, 24, 27, 0.1)",
    shadow: "0 1px 2px rgba(24, 24, 27, 0.04), 0 18px 40px -20px rgba(24, 24, 27, 0.16)",
    light: "#18181b",
    fill: 0.28,
    edge: 0.7,
  },
} as const;

const NOISE_BG = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

function buildRadialStops(color: string, softness: number) {
  const s = clamp(softness, 0, 1);
  const inner = (1 - s) ** 1.5 * 0.85;
  const stop = (alpha: number, pct: number) =>
    `color-mix(in srgb, ${color} ${(alpha * 100).toFixed(2)}%, transparent) ${(pct * 100).toFixed(2)}%`;
  const parts = [stop(1, 0)];
  for (let i = 0; i <= 14; i++) {
    const pos = inner + ((1 - inner) * i) / 14;
    const t = (pos - inner) / (1 - inner);
    const linear = 1 - t * t * (3 - 2 * t);
    const gauss = Math.exp(-4.6 * t * t) * (1 - t ** 6);
    parts.push(stop(linear + (gauss - linear) * s, pos));
  }
  return parts.join(", ");
}

export type SpotlightCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  spotlightColor?: string;
  intensity?: number;
  spotlightSize?: number;
  softness?: number;
  shape?: "circle" | "beam";
  borderGlow?: number;
  proximity?: number;
  smoothing?: number;
  ambient?: boolean;
  flare?: boolean;
  grain?: number;
  theme?: "dark" | "light";
};

export default function SpotlightCard({
  children,
  className = "",
  style,
  spotlightColor = "#ff7d88",
  intensity = 0.85,
  spotlightSize = 320,
  softness = 0.85,
  shape = "circle",
  borderGlow = 0.55,
  proximity = 70,
  smoothing = 0.35,
  ambient = false,
  flare = false,
  grain = 0,
  theme = "light",
  ...rest
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const grainRef = useRef<HTMLSpanElement>(null);
  const edgeRef = useRef<HTMLSpanElement>(null);
  const wakeRef = useRef<(() => void) | null>(null);

  const palette = THEMES[theme] ?? THEMES.light;
  const lightColor = spotlightColor ?? palette.light;
  const params = {
    shape: shape === "beam" ? ("beam" as const) : ("circle" as const),
    fill: buildRadialStops(lightColor, softness),
    edge: buildRadialStops(lightColor, 1),
    size: Math.max(20, spotlightSize),
    intensity: clamp(intensity, 0, 1) * palette.fill,
    borderGlow: clamp(borderGlow, 0, 1) * palette.edge,
    proximity: Math.max(0, proximity),
    smoothing: clamp(smoothing, 0, 1),
    ambient,
    flare,
    grain: clamp(grain, 0, 1),
  };
  const paramsRef = useRef(params);

  useEffect(() => {
    paramsRef.current = params;
    wakeRef.current?.();
  });

  useEffect(() => {
    const card = cardRef.current;
    const light = lightRef.current;
    const grainEl = grainRef.current;
    const edge = edgeRef.current;
    if (!card || !light || !grainEl || !edge) return;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const cur = { x: 0, y: 0, presence: 0, flare: 0, time: Math.random() * 60, pressed: false, visible: true };
    const pointer = { x: 0, y: 0, active: false };
    const cache = { light: "", edge: "", noise: "" };
    let focusedChild: Element | null = null;
    let rafId = 0;
    let lastTime = 0;
    let alive = true;

    const gradientFor = (cfg: typeof params, radius: number, x: number, y: number, stops: string) => {
      if (cfg.shape === "beam") {
        const ry = Math.max(radius * 0.6, y + radius * 0.55);
        return `radial-gradient(${(radius * 0.55).toFixed(1)}px ${ry.toFixed(1)}px at ${x.toFixed(1)}px 0px, ${stops})`;
      }
      return `radial-gradient(circle ${radius.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px, ${stops})`;
    };

    const paint = (cfg: typeof params) => {
      const r = cfg.size * (1 + 0.2 * cur.flare);
      const boost = 1 + 0.7 * cur.flare;
      const gLight = gradientFor(cfg, r, cur.x, cur.y, cfg.fill);
      const gEdge = gradientFor(cfg, r * 0.6, cur.x, cfg.shape === "beam" ? 0 : cur.y, cfg.edge);
      if (gLight !== cache.light) {
        cache.light = gLight;
        light.style.background = gLight;
      }
      if (gEdge !== cache.edge) {
        cache.edge = gEdge;
        edge.style.background = gEdge;
      }
      light.style.opacity = String(Math.min(1, cur.presence * cfg.intensity * boost));
      edge.style.opacity = String(Math.min(1, cur.presence * cfg.borderGlow * boost));
      const mask = cfg.grain > 0 ? gradientFor(cfg, r, cur.x, cur.y, "#000 0%, transparent 100%") : "none";
      if (mask !== cache.noise) {
        cache.noise = mask;
        grainEl.style.webkitMaskImage = mask;
        grainEl.style.maskImage = mask;
      }
      grainEl.style.opacity = String(cur.presence * cfg.grain);
    };

    const step = (now: number) => {
      rafId = 0;
      if (!alive) return;
      const cfg = paramsRef.current;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const rect = card.getBoundingClientRect();

      let tx = cur.x;
      let ty = cur.y;
      let targetPres = 0;

      if (focusedChild && card.contains(focusedChild)) {
        const cr = focusedChild.getBoundingClientRect();
        tx = cr.left + cr.width / 2 - rect.left;
        ty = cr.top + cr.height / 2 - rect.top;
        targetPres = 1;
      } else if (pointer.active) {
        tx = pointer.x - rect.left;
        ty = pointer.y - rect.top;
        const outside = Math.hypot(Math.max(0, -tx, tx - rect.width), Math.max(0, -ty, ty - rect.height));
        if (outside === 0) targetPres = 1;
        else if (cfg.proximity > 0) targetPres = Math.max(0, 1 - outside / cfg.proximity) ** 2;
      }

      if (targetPres < 0.6 && cfg.ambient && cur.visible) {
        if (!reduce) cur.time += dt;
        const blend = (0.6 - targetPres) / 0.6;
        tx += (rect.width * (0.5 + 0.34 * Math.sin(cur.time * 0.43)) - tx) * blend;
        ty += (rect.height * (0.5 + 0.3 * Math.sin(cur.time * 0.61 + 1.3)) - ty) * blend;
        targetPres = 0.6;
      }

      if (cur.presence < 0.02 && targetPres > 0 && !cfg.ambient) {
        cur.x = tx;
        cur.y = ty;
      }

      const posLerp = reduce || cfg.smoothing === 0 ? 1 : 1 - Math.exp(-dt / (0.015 + cfg.smoothing * 0.22));
      cur.x += (tx - cur.x) * posLerp;
      cur.y += (ty - cur.y) * posLerp;

      const presLerp = reduce ? 1 : 1 - Math.exp(-dt / (targetPres > cur.presence ? 0.1 : 0.32));
      cur.presence += (targetPres - cur.presence) * presLerp;
      if (Math.abs(targetPres - cur.presence) < 0.002) cur.presence = targetPres;

      const targetFlare = cur.pressed && cfg.flare && !reduce ? 1 : 0;
      cur.flare += (targetFlare - cur.flare) * (1 - Math.exp(-dt / (targetFlare ? 0.05 : 0.28)));
      if (Math.abs(targetFlare - cur.flare) < 0.002) cur.flare = targetFlare;

      paint(cfg);

      const settled =
        Math.abs(tx - cur.x) <= 0.1 &&
        Math.abs(ty - cur.y) <= 0.1 &&
        cur.presence === targetPres &&
        cur.flare === targetFlare;

      if (!settled || (cfg.ambient && cur.visible && !reduce)) {
        rafId = requestAnimationFrame(step);
      }
    };

    const wake = () => {
      if (!rafId && alive) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(step);
      }
    };
    wakeRef.current = wake;

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      if (cur.presence > 0 || paramsRef.current.proximity > 0 || (e.target instanceof Node && card.contains(e.target))) {
        wake();
      }
    };

    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) {
        pointer.active = false;
        wake();
      }
    };

    const onDown = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
      cur.pressed = true;
      wake();
    };

    const onUp = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") pointer.active = false;
      if (cur.pressed || e.pointerType === "mouse") {
        cur.pressed = false;
        wake();
      }
    };

    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof Element && e.target.matches(":focus-visible")) {
        focusedChild = e.target;
        wake();
      }
    };

    const onFocusOut = (e: FocusEvent) => {
      if (!(e.relatedTarget instanceof Node) || !card.contains(e.relatedTarget)) {
        focusedChild = null;
        wake();
      }
    };

    const onScroll = () => {
      if (pointer.active || cur.presence > 0) wake();
    };

    const io = new IntersectionObserver((entries) => {
      cur.visible = entries.some((en) => en.isIntersecting);
      if (cur.visible) wake();
    });

    io.observe(card);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    document.addEventListener("pointerout", onOut as EventListener);
    card.addEventListener("pointerdown", onDown);
    card.addEventListener("focusin", onFocusIn);
    card.addEventListener("focusout", onFocusOut);

    wake();

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("scroll", onScroll, { capture: true });
      document.removeEventListener("pointerout", onOut as EventListener);
      card.removeEventListener("pointerdown", onDown);
      card.removeEventListener("focusin", onFocusIn);
      card.removeEventListener("focusout", onFocusOut);
      wakeRef.current = null;
    };
  }, []);

  return (
    <div
      ref={cardRef}
      className={`spotlight-card${className ? ` ${className}` : ""}`}
      style={
        {
          "--spotlight-card-surface": palette.surface,
          "--spotlight-card-border": palette.border,
          "--spotlight-card-shadow": palette.shadow,
          ...style,
        } as CSSProperties
      }
      {...rest}
    >
      <span ref={lightRef} className="spotlight-card__light" aria-hidden="true" />
      <span ref={grainRef} className="spotlight-card__grain" style={{ backgroundImage: NOISE_BG }} aria-hidden="true" />
      {children}
      <span className="spotlight-card__border" aria-hidden="true" />
      <span ref={edgeRef} className="spotlight-card__edge" aria-hidden="true" />
    </div>
  );
}
