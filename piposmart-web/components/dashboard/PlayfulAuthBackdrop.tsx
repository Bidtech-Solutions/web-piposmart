"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";

type Bubble = {
  x: number;
  y: number;
  r: number;
  speed: number;
  sway: number;
  phase: number;
  alpha: number;
};

function SoapBubblesCanvas({ stageRef }: { stageRef: React.RefObject<HTMLDivElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let w = 0;
    let h = 0;
    let bubbles: Bubble[] = [];
    let t = 0;
    let rafId = 0;
    let lastNow = 0;
    let visible = true;

    const spawn = (initial: boolean): Bubble => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 24 + Math.random() * 24,
      r: 7 + Math.random() ** 1.6 * 17,
      speed: 17 + Math.random() * 25,
      sway: 6 + Math.random() * 12,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.45 + Math.random() * 0.4,
    });

    const resize = () => {
      w = stage.clientWidth;
      h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w > 900 ? 24 : 14;
      if (bubbles.length !== count) {
        bubbles = Array.from({ length: count }, () => spawn(true));
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = lastNow ? Math.min((now - lastNow) / 1000, 0.05) : 1 / 60;
      lastNow = now;
      t += dt;
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speed * dt;
        if (b.y < -30) {
          bubbles[i] = spawn(false);
          continue;
        }
        const bx = b.x + Math.sin(t * 0.9 + b.phase) * b.sway;
        const edgeFade = Math.min(1, (h - b.y) / 90 + 0.15, (b.y + 30) / 130 + 0.05);
        const alpha = Math.max(0, Math.min(1, edgeFade)) * b.alpha;
        if (alpha <= 0.01) continue;

        ctx.beginPath();
        ctx.arc(bx, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.12 * alpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.56 * alpha})`;
        ctx.lineWidth = Math.max(1, b.r * 0.07);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(bx - b.r * 0.35, b.y - b.r * 0.38, b.r * 0.22, b.r * 0.11, -0.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${0.82 * alpha})`;
        ctx.fill();
      }

      if (visible) {
        rafId = requestAnimationFrame(tick);
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    const onVisibility = () => {
      visible = document.visibilityState === "visible";
      if (visible && !rafId) {
        lastNow = 0;
        rafId = requestAnimationFrame(tick);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    rafId = requestAnimationFrame(tick);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stageRef]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
      aria-hidden="true"
    />
  );
}

export function PlayfulLaundryCorner() {
  return (
    <div
      className="pointer-events-none absolute bottom-[96px] right-5 z-[6] hidden select-none lg:block xl:bottom-[110px] xl:right-12"
      aria-hidden="true"
    >
      <div className="relative flex items-end justify-center">
        {/* Bayangan lantai lembut */}
        <div
          className="absolute -bottom-1 left-1/2 h-6 w-[92%] -translate-x-1/2 rounded-full"
          style={{
            background:
              "radial-gradient(50% 50% at 50% 50%, rgba(110, 0, 12, 0.28), rgba(110, 0, 12, 0) 72%)",
          }}
        />

        {/* Keranjang Laundry (kiri, ukuran compact) */}
        <Image
          src="/assets/img-3-basket.webp"
          alt=""
          width={160}
          height={160}
          unoptimized
          className="pipo-bob relative z-20 -mr-5 mb-2 w-[72px] drop-shadow-[0_12px_16px_rgba(110,0,12,0.25)] xl:w-[84px]"
        />

        {/* Mesin Cuci Mini + Putaran Cucian di Dalam Drum */}
        <div className="relative z-10 aspect-[847/900] w-[155px] shrink-0 xl:w-[180px]">
          <div
            className="absolute rounded-full bg-white"
            style={{ left: "22%", top: "31.2%", width: "61%", aspectRatio: "1" }}
          />
          <Image
            src="/assets/img-5-machine.webp"
            alt=""
            width={160}
            height={160}
            priority
            unoptimized
            className="pipo-load-spin absolute block"
            style={{ left: "22%", top: "31.2%", width: "61%" }}
          />
          <Image
            src="/assets/img-6-machine-body.webp"
            alt=""
            width={240}
            height={255}
            priority
            unoptimized
            className="relative z-10 block h-full w-full drop-shadow-[0_18px_22px_rgba(110,0,12,0.28)]"
          />
        </div>

        {/* Tumpukan Handuk Terlipat (kanan, ukuran compact) */}
        <Image
          src="/assets/img-4-folded.webp"
          alt=""
          width={150}
          height={150}
          unoptimized
          className="pipo-bob-alt relative z-20 -ml-5 mb-2.5 w-[68px] drop-shadow-[0_12px_16px_rgba(110,0,12,0.25)] xl:w-[80px]"
        />
      </div>
    </div>
  );
}

export default function PlayfulAuthBackdrop({
  children,
  showRightLaundry = true,
}: {
  children: ReactNode;
  showRightLaundry?: boolean;
}) {
  const stageRef = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={stageRef}
      className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-4 pb-24 pt-20 sm:px-8 lg:py-16"
      style={{
        fontFamily: "var(--font-jakarta), system-ui, sans-serif",
        background:
          "radial-gradient(58% 52% at 74% 38%, rgba(255, 110, 110, 0.52), rgba(255, 96, 96, 0) 70%), radial-gradient(46% 40% at 14% 10%, rgba(255, 86, 86, 0.34), rgba(255, 70, 70, 0) 72%), radial-gradient(120% 90% at 50% 42%, #ec0a16 0%, #dd050f 52%, #c4000d 100%)",
      }}
    >
      {/* Vignette halus di pinggir panggung merah */}
      <div
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          background:
            "radial-gradient(115% 100% at 50% 40%, transparent 58%, rgba(120, 0, 8, 0.32) 100%)",
        }}
        aria-hidden="true"
      />

      {/* Siluet drum mesin cuci berputar halus tepat di belakang card tengah */}
      <svg
        className="pointer-events-none absolute left-1/2 top-1/2 z-[1] aspect-square w-[680px] max-w-[115vw] -translate-x-1/2 -translate-y-1/2 opacity-90"
        viewBox="0 0 1000 1000"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="pipoAuthDrumGlow" cx="50%" cy="50%" r="52%">
            <stop offset="0" stopColor="rgba(255,220,222,0.28)" />
            <stop offset="0.6" stopColor="rgba(255,150,155,0.10)" />
            <stop offset="1" stopColor="rgba(255,120,125,0)" />
          </radialGradient>
        </defs>
        <circle cx="500" cy="500" r="490" fill="url(#pipoAuthDrumGlow)" />
        <g className="pipo-drum-rotor">
          <circle cx="500" cy="500" r="392" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="3" />
          <circle
            cx="500"
            cy="500"
            r="365"
            fill="none"
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="10"
            strokeDasharray="14 22"
          />
          <circle cx="500" cy="500" r="295" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="2" />
          {[15, 135, 255].map((deg) => (
            <path
              key={deg}
              d="M500 500 m0 -368 a368 368 0 0 1 128 26 l-34 66 a300 300 0 0 0 -94 -20 Z"
              fill="rgba(255,255,255,0.045)"
              transform={`rotate(${deg} 500 500)`}
            />
          ))}
        </g>
      </svg>

      {/* Canvas gelembung sabun hidup */}
      <SoapBubblesCanvas stageRef={stageRef} />

      {/* Brand Piposmart PRO di pojok kiri atas (selaras Header piposmart.com) */}
      <Link
        href="/"
        aria-label="Piposmart, kembali ke beranda"
        className="absolute left-5 top-5 z-20 inline-flex items-center gap-2.5 text-white transition hover:opacity-90 sm:left-8 sm:top-7"
      >
        <Image
          src="/assets/img-1-mark.png"
          alt="Piposmart"
          width={32}
          height={32}
          priority
          unoptimized
          className="h-8 w-8 object-contain drop-shadow-xs"
        />
        <span
          className="text-[19px] font-extrabold tracking-tight"
          style={{ fontFamily: "var(--font-baloo), var(--font-jakarta), system-ui, sans-serif" }}
        >
          Piposmart
        </span>
        <span className="rounded-full border border-white/35 bg-white/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wider text-white">
          PRO
        </span>
      </Link>

      {/* Konten Utama (Terpusat) */}
      <div className="relative z-10 flex w-full justify-center">{children}</div>

      {/* Aset Laundry Mini di Kanan Bawah di atas Ombak Busa */}
      {showRightLaundry && <PlayfulLaundryCorner />}

      {/* Ombak busa laundry khas piposmart.com di tepi bawah */}
      <svg
        className="pointer-events-none absolute bottom-0 left-0 z-[5] h-[72px] w-full sm:h-[96px]"
        viewBox="0 0 1440 120"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
      >
        <g fill="#fff6f4">
          <rect x="-90" y="104" width="1620" height="22" />
          <circle cx="-36" cy="126" r="58" />
          <circle cx="34" cy="122" r="42" />
          <circle cx="104" cy="128" r="66" />
          <circle cx="188" cy="124" r="38" />
          <circle cx="252" cy="127" r="55" />
          <circle cx="330" cy="121" r="34" />
          <circle cx="392" cy="128" r="63" />
          <circle cx="478" cy="123" r="40" />
          <circle cx="548" cy="127" r="57" />
          <circle cx="630" cy="122" r="36" />
          <circle cx="700" cy="128" r="68" />
          <circle cx="788" cy="124" r="41" />
          <circle cx="860" cy="127" r="56" />
          <circle cx="942" cy="121" r="35" />
          <circle cx="1012" cy="128" r="64" />
          <circle cx="1098" cy="123" r="40" />
          <circle cx="1170" cy="127" r="58" />
          <circle cx="1252" cy="122" r="37" />
          <circle cx="1324" cy="128" r="66" />
          <circle cx="1410" cy="124" r="43" />
          <circle cx="1484" cy="127" r="59" />
          <circle cx="70" cy="108" r="20" />
          <circle cx="218" cy="104" r="17" />
          <circle cx="360" cy="110" r="21" />
          <circle cx="512" cy="105" r="18" />
          <circle cx="666" cy="109" r="20" />
          <circle cx="822" cy="104" r="17" />
          <circle cx="978" cy="110" r="21" />
          <circle cx="1134" cy="105" r="18" />
          <circle cx="1288" cy="109" r="20" />
          <circle cx="1446" cy="106" r="18" />
        </g>
      </svg>
    </div>
  );
}
