"use client";

import { AnimatePresence, motion, MotionConfig, type Transition } from "motion/react";
import type { CSSProperties } from "react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";

export type RotatingTextHandle = {
  next: () => void;
  previous: () => void;
  jumpTo: (index: number) => void;
  reset: () => void;
};

type Effect = "slide" | "flip" | "blur" | "scale" | "drop";

const EFFECTS = {
  slide: (up: boolean) => ({
    initial: { y: up ? "100%" : "-100%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: up ? "-120%" : "120%", opacity: 0 },
    transition: { type: "spring", damping: 25, stiffness: 300 } as Transition,
    exitTransition: undefined as Transition | undefined,
  }),
  flip: (up: boolean) => ({
    initial: { rotateX: up ? -90 : 90, opacity: 0, transformPerspective: 480 },
    animate: { rotateX: 0, opacity: 1, transformPerspective: 480 },
    exit: { rotateX: up ? 90 : -90, opacity: 0, transformPerspective: 480 },
    transition: { type: "tween", duration: 0.6, ease: [0.34, 1.4, 0.64, 1] } as Transition,
    exitTransition: { type: "tween", duration: 0.32, ease: [0.5, 0, 0.75, 0] } as Transition,
  }),
  blur: (up: boolean) => ({
    initial: { y: up ? "45%" : "-45%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: up ? "-45%" : "45%", opacity: 0 },
    transition: { type: "tween", duration: 0.55, ease: [0.22, 1, 0.36, 1] } as Transition,
    exitTransition: undefined as Transition | undefined,
  }),
  scale: (up: boolean) => ({
    initial: { scale: up ? 0.35 : 1.7, opacity: 0 },
    animate: { scale: 1, opacity: 1 },
    exit: { scale: up ? 1.7 : 0.35, opacity: 0 },
    transition: { type: "spring", damping: 17, stiffness: 240 } as Transition,
    exitTransition: undefined as Transition | undefined,
  }),
  drop: () => ({
    initial: { y: "-110%", opacity: 0 },
    animate: { y: 0, opacity: 1 },
    exit: { y: "110%", opacity: 0 },
    transition: { type: "spring", damping: 18, stiffness: 320, mass: 0.9 } as Transition,
    exitTransition: { type: "tween", duration: 0.3, ease: [0.55, 0, 1, 0.45] } as Transition,
  }),
};

const segmenter =
  typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;

const splitGraphemes = (text: string) =>
  segmenter ? Array.from(segmenter.segment(text), (s) => s.segment) : Array.from(text);

const addBlurFilter = (state: Record<string, unknown>, filter: string) => ({ ...state, filter });

export type RotatingTextProps = {
  texts: string[];
  transition?: Transition;
  effect?: Effect;
  direction?: "up" | "down";
  animatePresenceMode?: "wait" | "sync" | "popLayout";
  animatePresenceInitial?: boolean;
  rotationInterval?: number;
  staggerDuration?: number;
  staggerFrom?: "first" | "last" | "center" | "random";
  loop?: boolean;
  auto?: boolean;
  pauseOnHover?: boolean;
  blur?: number;
  splitBy?: "characters" | "words" | "lines";
  mainClassName?: string;
  splitLevelClassName?: string;
  elementLevelClassName?: string;
  style?: CSSProperties;
  onNext?: (index: number) => void;
};

const RotatingText = forwardRef<RotatingTextHandle, RotatingTextProps>(
  (
    {
      texts,
      transition,
      effect = "slide",
      direction = "up",
      animatePresenceMode = "wait",
      animatePresenceInitial = false,
      rotationInterval = 2000,
      staggerDuration = 0,
      staggerFrom = "first",
      loop = true,
      auto = true,
      pauseOnHover = false,
      blur = 0,
      splitBy = "characters",
      mainClassName,
      splitLevelClassName,
      elementLevelClassName,
      style,
      onNext,
    },
    ref,
  ) => {
    const [index, setIndex] = useState(0);
    const [hovered, setHovered] = useState(false);
    const indexRef = useRef(0);
    const onNextRef = useRef(onNext);
    onNextRef.current = onNext;

    const maxIdx = Math.max(texts.length - 1, 0);
    const safeIdx = Math.min(index, maxIdx);

    const words = useMemo(() => {
      const text = texts[safeIdx] ?? "";
      if (splitBy === "characters") {
        const list = text.split(" ");
        return list.map((w, i) => ({ characters: splitGraphemes(w), needsSpace: i !== list.length - 1 }));
      }
      if (splitBy === "words") {
        return text.split(" ").map((w, i, arr) => ({ characters: [w], needsSpace: i !== arr.length - 1 }));
      }
      return text.split("\n").map((w, i, arr) => ({ characters: [w], needsSpace: i !== arr.length - 1 }));
    }, [texts, safeIdx, splitBy]);

    const { totalChars, shuffled } = useMemo(() => {
      const total = words.reduce((acc, w) => acc + w.characters.length, 0);
      const arr = Array.from({ length: total }, (_, i) => i).sort(() => Math.random() - 0.5);
      return { totalChars: total, shuffled: arr };
    }, [words]);

    const delayFor = (charPos: number) => {
      if (staggerFrom === "first") return charPos * staggerDuration;
      if (staggerFrom === "last") return (totalChars - 1 - charPos) * staggerDuration;
      if (staggerFrom === "center") return Math.abs(Math.floor(totalChars / 2) - charPos) * staggerDuration;
      return shuffled[charPos] * staggerDuration;
    };

    const goTo = useCallback((nextIdx: number) => {
      if (nextIdx !== indexRef.current) {
        indexRef.current = nextIdx;
        setIndex(nextIdx);
        onNextRef.current?.(nextIdx);
      }
    }, []);

    const next = useCallback(() => {
      const cur = Math.min(indexRef.current, maxIdx);
      goTo(cur < maxIdx ? cur + 1 : loop ? 0 : cur);
    }, [maxIdx, loop, goTo]);

    const previous = useCallback(() => {
      const cur = Math.min(indexRef.current, maxIdx);
      goTo(cur > 0 ? cur - 1 : loop ? maxIdx : cur);
    }, [maxIdx, loop, goTo]);

    const jumpTo = useCallback((i: number) => goTo(Math.max(0, Math.min(i, maxIdx))), [maxIdx, goTo]);
    const reset = useCallback(() => goTo(0), [goTo]);

    useImperativeHandle(ref, () => ({ next, previous, jumpTo, reset }), [next, previous, jumpTo, reset]);

    useEffect(() => {
      if (!auto || (pauseOnHover && hovered)) return;
      const timer = setTimeout(next, rotationInterval);
      return () => clearTimeout(timer);
    }, [next, rotationInterval, auto, pauseOnHover, hovered, safeIdx]);

    const eff = EFFECTS[effect](direction !== "down");
    const blurPx = blur > 0 ? blur : effect === "blur" ? 10 : 0;
    const initState = blurPx > 0 ? addBlurFilter(eff.initial, `blur(${blurPx}px)`) : eff.initial;
    const animState = blurPx > 0 ? addBlurFilter(eff.animate, "blur(0px)") : eff.animate;
    const exitState = blurPx > 0 ? addBlurFilter(eff.exit, `blur(${blurPx}px)`) : eff.exit;
    const activeTransition = transition ?? eff.transition;
    const activeExitTrans = transition ? undefined : eff.exitTransition;
    const charStyle: CSSProperties | undefined =
      effect === "flip" ? { transformOrigin: "50% 50% -0.45em", backfaceVisibility: "hidden" } : undefined;

    return (
      <MotionConfig reducedMotion="user">
        <motion.span
          className={["text-rotate", mainClassName].filter(Boolean).join(" ")}
          style={style}
          onMouseEnter={() => pauseOnHover && setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          layout
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
        >
          <span className="text-rotate-sr-only">{texts[safeIdx]}</span>
          <AnimatePresence mode={animatePresenceMode} initial={animatePresenceInitial}>
            <motion.span
              key={safeIdx}
              className={splitBy === "lines" ? "text-rotate-lines" : "text-rotate"}
              layout
              aria-hidden="true"
            >
              {words.map((word, wi) => {
                const startOffset = words.slice(0, wi).reduce((acc, w) => acc + w.characters.length, 0);
                return (
                  <span key={wi} className={["text-rotate-word", splitLevelClassName].filter(Boolean).join(" ")}>
                    {word.characters.map((char, ci) => {
                      const d = delayFor(startOffset + ci);
                      return (
                        <motion.span
                          key={ci}
                          initial={initState}
                          animate={animState}
                          exit={
                            activeExitTrans
                              ? { ...exitState, transition: { ...activeExitTrans, delay: d } }
                              : exitState
                          }
                          transition={{ ...activeTransition, delay: d }}
                          className={["text-rotate-element", elementLevelClassName].filter(Boolean).join(" ")}
                          style={charStyle}
                        >
                          {char}
                        </motion.span>
                      );
                    })}
                    {word.needsSpace && <span className="text-rotate-space"> </span>}
                  </span>
                );
              })}
            </motion.span>
          </AnimatePresence>
        </motion.span>
      </MotionConfig>
    );
  },
);

RotatingText.displayName = "RotatingText";
export default RotatingText;
