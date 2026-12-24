"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";

type CurvePoint = { x: number; y: number; angle: number };

function catmullRomSpline(points: [number, number][], segments = 80) {
  const padded = [points[0], ...points, points[points.length - 1]];
  const res: [number, number][] = [];
  for (let i = 1; i < padded.length - 2; i++) {
    const [p0, p1, p2, p3] = [padded[i - 1], padded[i], padded[i + 1], padded[i + 2]];
    for (let s = 0; s < segments; s++) {
      const t = s / segments;
      const t2 = t * t;
      const t3 = t2 * t;
      res.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  res.push(points[points.length - 1]);
  return res;
}

function buildBeltCurve(w: number, h: number) {
  let pts: [number, number][];
  if (w > 820) {
    const k = Math.min(1.08, Math.max(0.72, h / 900));
    pts = [
      [-0.1, 285],
      [0.08, 178],
      [0.29, 126],
      [0.49, 152],
      [0.66, 262],
      [0.8, 425],
      [0.93, 565],
      [1.12, 650],
    ].map(([rx, dy]) => [rx * w, h - dy * k]);
  } else {
    pts = [
      [-0.22, 500],
      [0.06, 330],
      [0.3, 212],
      [0.55, 182],
      [0.8, 252],
      [1, 400],
      [1.24, 520],
    // Hero yang pendek (satu layar) menurunkan jalur ikon supaya tidak lewat di belakang tombol.
    ].map(([rx, dy]) => [rx * w, h - dy * Math.min(1, (h / 844) ** 1.6)]);
  }

  const samples = catmullRomSpline(pts);
  const cumLen = [0];
  for (let i = 1; i < samples.length; i++) {
    cumLen.push(cumLen[i - 1] + Math.hypot(samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1]));
  }
  const length = cumLen[cumLen.length - 1];

  const pointAt = (dist: number): CurvePoint => {
    const d = ((dist % length) + length) % length;
    let lo = 0;
    let hi = cumLen.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cumLen[mid] <= d) lo = mid;
      else hi = mid;
    }
    const span = cumLen[hi] - cumLen[lo] || 1;
    const t = (d - cumLen[lo]) / span;
    const [x1, y1] = samples[lo];
    const [x2, y2] = samples[hi];
    return { x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t, angle: Math.atan2(y2 - y1, x2 - x1) };
  };

  return { length, pointAt };
}

type Bubble = {
  x: number;
  r: number;
  top: number;
  y: number;
  speed: number;
  sway: number;
  swayF: number;
  phase: number;
  alpha: number;
};

const ICON_SVG: ReactNode[] = [
  <svg key="i0" viewBox="0 0 48 48" width="40" height="40">
    <path d="M17.5 7.5 7 13l4.2 8.2 4.3-2V40a1.8 1.8 0 0 0 1.8 1.8h13.4A1.8 1.8 0 0 0 32.5 40V19.2l4.3 2L41 13 30.5 7.5a7.2 7.2 0 0 1-13 0Z" fill="currentColor" />
  </svg>,
  <svg key="i1" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17h34l-3.4 21a3 3 0 0 1-3 2.6H13.4a3 3 0 0 1-3-2.6L7 17Z" />
      <path d="M5 17h38" />
      <path d="M16 17c0-5 3.6-8 8-8s8 3 8 8" />
      <path d="M16 24v10M24 24v10M32 24v10" />
    </g>
  </svg>,
  <svg key="i2" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
      <rect x="9" y="6" width="30" height="36" rx="4" />
      <circle cx="24" cy="27" r="9.5" />
      <path d="M16.5 29.5c2.5-2.4 5-2.4 7.5 0s5 2.4 7.5 0" />
      <path d="M14 12h7" />
    </g>
    <circle cx="33.5" cy="12" r="2.2" fill="currentColor" />
  </svg>,
  <svg key="i3" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 6h9v6h-9z" />
      <path d="M18 12h6c6 0 9 3.4 9 9v17a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V17a5 5 0 0 1 5-5Z" />
      <path d="M20 19h7a3 3 0 0 1 3 3" />
    </g>
    <circle cx="23" cy="31" r="5" fill="#f4a41c" />
  </svg>,
  <svg key="i4" viewBox="0 0 48 48" width="40" height="40">
    <path d="M24 5c6.5 8.6 11 14.6 11 21a11 11 0 1 1-22 0c0-6.4 4.5-12.4 11-21Z" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinejoin="round" />
    <path d="M18.5 28a5.6 5.6 0 0 0 4 6.4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
  </svg>,
  <svg key="i5" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 38h32" />
      <path d="M10 38c0-7 5-11 14-11h14v11" />
      <path d="M16 27v-4a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v4" />
      <path d="M36 19c4-1 5-4 4-8" />
    </g>
    <circle cx="15" cy="43" r="1.8" fill="currentColor" />
    <circle cx="24" cy="43" r="1.8" fill="currentColor" />
    <circle cx="33" cy="43" r="1.8" fill="currentColor" />
  </svg>,
  <svg key="i6" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M24 20v-4a4.5 4.5 0 1 1 4.5-4.5" />
      <path d="M24 20 6.5 34.5A2.4 2.4 0 0 0 8.4 39h31.2a2.4 2.4 0 0 0 1.9-4.5L24 20Z" />
    </g>
  </svg>,
  <svg key="i7" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round">
      <rect x="10" y="9" width="28" height="8" rx="4" />
      <rect x="7" y="20" width="28" height="8" rx="4" />
      <rect x="12" y="31" width="28" height="8" rx="4" />
    </g>
  </svg>,
  <svg key="i8" viewBox="0 0 48 48" width="40" height="40">
    <g fill="none" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 6h10v15l6.5 5.5a7 7 0 0 1-4.4 12.4l-1.6.3A7 7 0 0 1 14 32.4V6Z" stroke="#e51418" />
      <path d="M14 13h10" stroke="#e51418" />
      <path d="M28 10h9v12l5 4.4a6 6 0 0 1-3.8 10.6l-1.2.2A6 6 0 0 1 28 31.4V10Z" stroke="currentColor" />
    </g>
  </svg>,
];

const TILE_COLORS = [
  "#e51418",
  "#e51418",
  "#1286c9",
  "#0a9a72",
  "#1286c9",
  "#e51418",
  "#e51418",
  "#0a9a72",
  "#f07d16",
];

export default function BubbleBelt({ heroRef }: { heroRef: React.RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const beltRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    const belt = beltRef.current;
    if (!hero || !canvas || !belt) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tiles = Array.from(belt.querySelectorAll<HTMLElement>(".tile"));

    let w = 0;
    let h = 0;
    let curve: ReturnType<typeof buildBeltCurve> | null = null;
    let activeCount = 0;
    let spacing = 0;
    let bubbles: Bubble[] = [];
    let time = 0;
    let beltOffset = 0;
    let visible = true;
    let running = false;
    let rafId = 0;
    let lastNow = 0;

    const spawnBubble = (initial: boolean): Bubble => {
      const mobile = w <= 820;
      const roll = Math.random();
      let x = 0;
      let farLeft = false;
      if (mobile) {
        x = (0.06 + Math.random() * 0.9) * w;
      } else if (roll < 0.5) {
        x = (0.57 + Math.random() * 0.42) * w;
      } else if (roll < 0.86) {
        x = (0.1 + Math.random() * 0.62) * w;
      } else {
        x = (0.02 + Math.random() * 0.3) * w;
        farLeft = true;
      }
      const scale = Math.min(1.25, Math.max(0.65, w / 1440));
      const r = (farLeft ? 6.5 + Math.random() * 5 : 7 + Math.random() ** 1.7 * 18) * scale;
      const low = Math.random() < 0.42;
      const top = mobile ? h * (0.36 + Math.random() * 0.14) : low ? h * (0.58 + Math.random() * 0.16) : -30;
      return {
        x,
        r,
        top,
        y: initial ? top + Math.random() * (h - top) : h + r + Math.random() * 30,
        speed: 17 + Math.random() * 30 + r * 0.55,
        sway: 6 + Math.random() * 13,
        swayF: 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        alpha: farLeft ? 0.5 : 0.68 + Math.random() * 0.32,
      };
    };

    const drawTiles = () => {
      if (!curve) return;
      for (let i = 0; i < activeCount; i++) {
        const pt = curve.pointAt(i * spacing + beltOffset);
        const bob1 = reduce ? 0 : Math.sin(time * 1.25 + i * 1.7);
        const bob2 = reduce ? 0 : Math.sin(time * 0.9 + i * 2.3) * 3.5;
        const nx = -Math.sin(pt.angle);
        const ny = Math.cos(pt.angle);
        const rot = ((pt.angle * 180) / Math.PI) * 0.8 + bob1 * 3;
        tiles[i].style.transform = `translate3d(${(pt.x + nx * bob2).toFixed(1)}px,${(pt.y + ny * bob2).toFixed(1)}px,0) translate(-50%,-50%) rotate(${rot.toFixed(1)}deg)`;
      }
    };

    const drawBubbles = (dt: number) => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < b.top) {
          bubbles[i] = spawnBubble(false);
          continue;
        }
        const bx = b.x + Math.sin(time * b.swayF * Math.PI * 2 * 0.16 + b.phase) * b.sway;
        const edgeFade = Math.min(1, (h - b.y) / 90 + 0.15, (b.y - b.top) / 130 + 0.05);
        let alpha = Math.max(0, Math.min(1, edgeFade)) * b.alpha;
        if (w > 820) {
          const textMask = Math.min(1, Math.max(0, (0.66 * w - bx) / (0.2 * w)));
          const yMask = Math.min(1, Math.max(0, Math.min((b.y - 0.06 * h) / (0.12 * h), (0.78 * h - b.y) / (0.12 * h))));
          alpha *= 1 - 0.72 * textMask * yMask;
        }
        if (alpha <= 0.01) continue;

        const g = ctx.createRadialGradient(bx - b.r * 0.35, b.y - b.r * 0.4, b.r * 0.1, bx, b.y, b.r);
        g.addColorStop(0, `rgba(255,255,255,${0.2 * alpha})`);
        g.addColorStop(0.55, `rgba(255,225,228,${0.05 * alpha})`);
        g.addColorStop(0.88, `rgba(255,255,255,${0.13 * alpha})`);
        g.addColorStop(1, `rgba(255,255,255,${0.02 * alpha})`);
        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, 7);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.62 * alpha})`;
        ctx.lineWidth = Math.max(1, b.r * 0.07);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(bx - b.r * 0.38, b.y - b.r * 0.44, b.r * 0.2, b.r * 0.11, -0.7, 0, 7);
        ctx.fillStyle = `rgba(255,255,255,${0.85 * alpha})`;
        ctx.fill();

        if (b.r > 8) {
          ctx.beginPath();
          ctx.arc(bx + b.r * 0.44, b.y + b.r * 0.5, Math.max(1.2, b.r * 0.07), 0, 7);
          ctx.fillStyle = `rgba(255,255,255,${0.5 * alpha})`;
          ctx.fill();
        }
      }
    };

    const measure = () => {
      w = hero.clientWidth;
      h = hero.clientHeight;
      if (!w || !h) return;
      curve = buildBeltCurve(w, h);
      const step = w > 820 ? 100 : 80;
      activeCount = 9 * Math.max(1, Math.round(curve.length / (9 * step)));
      activeCount = Math.min(activeCount, tiles.length - (tiles.length % 9));
      spacing = curve.length / activeCount;
      tiles.forEach((tile, idx) => {
        tile.style.display = idx < activeCount ? "" : "none";
      });
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w > 820 ? 30 : 17;
      if (bubbles.length !== count) {
        bubbles = Array.from({ length: count }, () => spawnBubble(true));
      }
      drawTiles();
    };

    const frame = (now: number) => {
      rafId = 0;
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 1 / 60;
      lastNow = now;
      time += dt;
      beltOffset -= 38 * dt;
      drawTiles();
      drawBubbles(dt);
      if (visible && !reduce) rafId = requestAnimationFrame(frame);
      else running = false;
    };

    const start = () => {
      if (!running && visible && !reduce) {
        running = true;
        lastNow = 0;
        rafId = requestAnimationFrame(frame);
      }
    };

    measure();
    setReady(true);
    if (reduce) ctx.clearRect(0, 0, w, h);

    const ro = new ResizeObserver(measure);
    ro.observe(hero);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          start();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
          running = false;
        }
      },
      { rootMargin: "80px" },
    );
    io.observe(hero);
    start();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      io.disconnect();
    };
  }, [heroRef]);

  const tileIndices = Array.from({ length: 27 }, (_, i) => i);

  return (
    <>
      <canvas ref={canvasRef} className="bubbles" aria-hidden="true" />
      <div ref={beltRef} className={`belt${ready ? " curve-ready" : ""}`} aria-hidden="true">
        {tileIndices.map((idx) => (
          <span key={idx} className="tile" style={{ color: TILE_COLORS[idx % 9] }} aria-hidden="true">
            {ICON_SVG[idx % 9]}
          </span>
        ))}
      </div>
    </>
  );
}
