"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";

import type { Locale } from "@/i18n";
import BlurText from "./react-bits/BlurText";
import GlareHover from "./react-bits/GlareHover";
import RotatingText from "./react-bits/RotatingText";
import { LINKS } from "./siteData";

const ROTATING_WORDS_ID = ["Bisnis", "Operasional", "Orderan", "Keuangan"];
const ROTATING_WORDS_EN = ["Business", "Operations", "Orders", "Finance"];

function StaggerGate({
  ms,
  placeholder,
  children,
}: {
  ms: number;
  placeholder: ReactNode;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(ms <= 0);
  useEffect(() => {
    if (open) return;
    const t = window.setTimeout(() => setOpen(true), ms);
    return () => window.clearTimeout(t);
  }, [ms, open]);
  return open ? <>{children}</> : <>{placeholder}</>;
}

function RotateLine({ words, fixedWord }: { words: string[]; fixedWord: string }) {
  const [rotReady, setRotReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setRotReady(true), 1550);
    return () => window.clearTimeout(t);
  }, []);

  const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");

  return (
    <span className="line line-rotate">
      <BlurText
        text={fixedWord}
        className="rotate-fixed"
        animateBy="words"
        direction="bottom"
        trigger="load"
        delay={95}
        stepDuration={0.42}
        blur={12}
        distance={34}
      />
      <span className="rotate-slot">
        <span className="rotate-sizer" aria-hidden="true">
          {longest}
        </span>
        {rotReady ? (
          <RotatingText
            texts={words}
            rotationInterval={3500}
            effect="blur"
            splitBy="characters"
            staggerDuration={0.035}
            staggerFrom="first"
            transition={{ type: "tween", duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
            animatePresenceMode="wait"
            auto
            mainClassName="rotate-word"
          />
        ) : (
          <span className="rotate-word">
            <BlurText
              text={words[0]}
              className="rotate-first"
              animateBy="words"
              direction="bottom"
              trigger="load"
              delay={95}
              stepDuration={0.42}
              blur={12}
              distance={34}
            />
          </span>
        )}
      </span>
    </span>
  );
}

export default function HomeHeroHeadline({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const headline = isEn
    ? "Laundry POS App for Business & Operations Management"
    : "Aplikasi Kasir Manajemen Bisnis & Operasional Laundry";
  const words = isEn ? ROTATING_WORDS_EN : ROTATING_WORDS_ID;
  const line1 = isEn ? "Laundry POS" : "Aplikasi Kasir";
  const fixedWord = isEn ? "Manage" : "Manajemen";
  const line3 = isEn ? "& Operations App" : "Laundry";
  const subCopy = isEn
    ? "One App, Every Laundry Operation Under Control"
    : "Satu Aplikasi Semua Urusan Laundry Terkendali";
  const ctaPrimary = isEn ? "14-Day Free Trial" : "Coba Gratis 14 Hari";
  const ctaSecondary = isEn ? "Schedule Demo" : "Jadwalkan Demo";

  return (
    <div className="copy">
      {/* Desktop: kata berganti. Mobile: satu kalimat diam. Dipilih lewat CSS (.h1-desktop / .h1-mobile). */}
      <h1 id="headline">
        <span className="h1-desktop">
            <StaggerGate
              ms={120}
              placeholder={
                <span className="line" style={{ visibility: "hidden" }}>
                  {line1}
                </span>
              }
            >
              <BlurText
                text={line1}
                className="line"
                animateBy="words"
                direction="bottom"
                trigger="load"
                delay={95}
                stepDuration={0.42}
                blur={12}
                distance={34}
              />
            </StaggerGate>

            <StaggerGate
              ms={380}
              placeholder={
                <span className="line" style={{ visibility: "hidden" }}>
                  {fixedWord} {words[1]}
                </span>
              }
            >
              <RotateLine words={words} fixedWord={fixedWord} />
            </StaggerGate>

            <StaggerGate
              ms={640}
              placeholder={
                <span className="line" style={{ visibility: "hidden" }}>
                  {line3}
                </span>
              }
            >
              <BlurText
                text={line3}
                className="line"
                animateBy="words"
                direction="bottom"
                trigger="load"
                delay={95}
                stepDuration={0.42}
                blur={12}
                distance={34}
              />
            </StaggerGate>
        </span>
        <span className="h1-mobile">{headline}</span>
      </h1>

      <p className="sub">{subCopy}</p>

      <div className="cta">
        <GlareHover
          className="glare-solid"
          width="auto"
          height="auto"
          background="transparent"
          borderRadius="999px"
          borderColor="transparent"
          style={{ border: "none" }}
          glareColor="#ff8492"
          glareOpacity={0.48}
          glareAngle={-32}
          glareSize={38}
          softness={0.75}
          variant="streak"
          blendMode="normal"
          rimGlint={false}
          mode="hover"
          transitionDuration={950}
        >
          <a className="btn btn-solid" href={LINKS.playStore} target="_blank" rel="noopener noreferrer">
            {ctaPrimary}
          </a>
        </GlareHover>

        <GlareHover
          className="glare-ghost"
          width="auto"
          height="auto"
          background="transparent"
          borderRadius="999px"
          borderColor="transparent"
          style={{ border: "none" }}
          glareColor="#ffffff"
          glareOpacity={0.5}
          glareAngle={-32}
          glareSize={38}
          softness={0.75}
          variant="streak"
          blendMode="normal"
          rimGlint={false}
          mode="hover"
          transitionDuration={950}
        >
          <a className="btn btn-ghost" href={LINKS.whatsappDemo} target="_blank" rel="noopener noreferrer">
            {ctaSecondary}
          </a>
        </GlareHover>
      </div>
    </div>
  );
}
