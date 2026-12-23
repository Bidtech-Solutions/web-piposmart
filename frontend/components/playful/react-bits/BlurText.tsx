"use client";

import { motion, MotionConfig, type Transition } from "motion/react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";

type Direction = "top" | "bottom" | "left" | "right";
type Effect = "blur" | "zoom" | "tilt" | "focus" | "drift";
type StaggerFrom = "start" | "end" | "center" | "random";
type Trigger = "view" | "load" | "hover" | "click";

type Frame = Record<string, string | number | undefined>;

const DIR_AXIS: Record<Direction, ["x" | "y", number]> = {
  top: ["y", -1],
  bottom: ["y", 1],
  left: ["x", -1],
  right: ["x", 1],
};

const SPRING_KEYS = new Set(["x", "y", "scale", "rotateX", "rotateY", "skewX"]);
const EASE_OUT: [number, number, number, number] = [0.33, 1, 0.68, 1];
const EASE_FOCUS: [number, number, number, number] = [0.65, 0, 0.35, 1];
const EASE_EXIT: [number, number, number, number] = [0.55, 0, 0.9, 0.45];
const EASE_COLOR = "cubic-bezier(0.22, 1, 0.36, 1)";

const blurVal = (px: number) => `blur(${Math.max(0, px)}px)`;

function buildPreset(effect: Effect, direction: Direction, blur: number, distance: number) {
  const [axis, sign] = DIR_AXIS[direction] ?? DIR_AXIS.top;
  const b = Math.max(0, blur);

  if (effect === "zoom") {
    return {
      from: { filter: blurVal(b * 1.2), opacity: 0, scale: 1.4, [axis]: sign * distance * 0.35 },
      steps: [
        { filter: blurVal(b * 0.2), opacity: 0.9, scale: 0.97, [axis]: -sign * distance * 0.03 },
        { filter: blurVal(0), opacity: 1, scale: 1, [axis]: 0 },
      ],
      exit: { filter: blurVal(b), opacity: 0, scale: 0.82, [axis]: -sign * distance * 0.2 },
      times: [0, 0.6, 1],
      fade: EASE_OUT as [number, number, number, number] | "linear",
      bounce: 0.25 as number | null,
      settle: 0.5,
      exitEase: EASE_EXIT,
      origin: undefined as CSSProperties | undefined,
    };
  }
  if (effect === "tilt") {
    const rot = axis === "y" ? "rotateX" : "rotateY";
    const rSign = axis === "y" ? -sign : sign;
    return {
      from: { filter: blurVal(b), opacity: 0, [rot]: rSign * 55, [axis]: sign * distance * 0.5, transformPerspective: 600 },
      steps: [
        { filter: blurVal(b * 0.15), opacity: 0.95, [rot]: -rSign * 8, [axis]: -sign * distance * 0.04, transformPerspective: 600 },
        { filter: blurVal(0), opacity: 1, [rot]: 0, [axis]: 0, transformPerspective: 600 },
      ],
      exit: { filter: blurVal(b), opacity: 0, [rot]: -rSign * 40, [axis]: -sign * distance * 0.3, transformPerspective: 600 },
      times: [0, 0.6, 1],
      fade: EASE_OUT,
      bounce: 0.3 as number | null,
      settle: 0.8,
      exitEase: EASE_EXIT,
      origin: undefined as CSSProperties | undefined,
    };
  }
  if (effect === "focus") {
    const end: Frame = { filter: blurVal(b * 1.4), opacity: 0.32, scale: 1.12 };
    return {
      from: end,
      steps: [
        { filter: blurVal(b * 0.1), opacity: 0.95, scale: 0.995 },
        { filter: blurVal(0), opacity: 1, scale: 1 },
      ],
      exit: end,
      times: [0, 0.72, 1],
      fade: EASE_FOCUS,
      bounce: null,
      settle: 1,
      exitEase: EASE_FOCUS,
      origin: undefined as CSSProperties | undefined,
    };
  }
  if (effect === "drift") {
    const xSign = direction === "right" ? 1 : -1;
    const ySign = axis === "y" ? sign : 0;
    return {
      from: { filter: blurVal(b), opacity: 0, x: xSign * distance * 1.6, y: ySign * distance * 0.3, skewX: xSign * 28 },
      steps: [
        { filter: blurVal(b * 0.15), opacity: 0.95, x: -xSign * distance * 0.06, y: 0, skewX: -xSign * 7 },
        { filter: blurVal(0), opacity: 1, x: 0, y: 0, skewX: 0 },
      ],
      exit: { filter: blurVal(b), opacity: 0, x: -xSign * distance * 1.2, y: -ySign * distance * 0.2, skewX: xSign * 20 },
      times: [0, 0.62, 1],
      fade: EASE_OUT,
      bounce: 0.3 as number | null,
      settle: 0.55,
      exitEase: EASE_EXIT,
      origin: undefined as CSSProperties | undefined,
    };
  }
  return {
    from: { filter: blurVal(b), opacity: 0, [axis]: sign * distance },
    steps: [
      { filter: blurVal(b / 2), opacity: 0.5, [axis]: (-sign * distance) / 10 },
      { filter: blurVal(0), opacity: 1, [axis]: 0 },
    ],
    exit: { filter: blurVal(b), opacity: 0, [axis]: -sign * distance * 0.6 },
    times: [0, 0.5, 1],
    fade: "linear" as const,
    bounce: 0.35 as number | null,
    settle: 0.5,
    exitEase: EASE_EXIT,
    origin: undefined as CSSProperties | undefined,
  };
}

function buildKeyframes(from: Frame, steps: Frame[]) {
  const keys = new Set([...Object.keys(from), ...steps.flatMap((s) => Object.keys(s))]);
  const out: Record<string, (string | number | undefined)[]> = {};
  keys.forEach((k) => {
    out[k] = [from[k], ...steps.map((s) => s[k])];
  });
  return out;
}

function buildStaggerOrder(count: number, from: StaggerFrom, seedText: string) {
  const idx = Array.from({ length: count }, (_, i) => i);
  if (from === "end") return idx.map((i) => count - 1 - i);
  if (from === "center") {
    const mid = (count - 1) / 2;
    const evenAdj = count % 2 === 0 ? 0.5 : 0;
    return idx.map((i) => Math.abs(i - mid) - evenAdj);
  }
  if (from === "random") {
    let h = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      h = Math.imul(h ^ seedText.charCodeAt(i), 16777619) >>> 0;
    }
    const rand = () => {
      h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
      return h / 4294967296;
    };
    const arr = idx.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    arr.forEach((v, pos) => {
      idx[v] = pos;
    });
  }
  return idx;
}

export type BlurTextProps = {
  text?: string;
  delay?: number;
  className?: string;
  animateBy?: "words" | "letters";
  direction?: Direction;
  threshold?: number;
  rootMargin?: string;
  stepDuration?: number;
  blur?: number;
  distance?: number;
  effect?: Effect;
  staggerFrom?: StaggerFrom;
  trigger?: Trigger;
  loop?: boolean;
  loopDelay?: number;
  color?: string;
  fromColor?: string;
  focusOnHover?: boolean;
  onAnimationComplete?: () => void;
};

export default function BlurText({
  text = "",
  delay = 200,
  className = "",
  animateBy = "words",
  direction = "top",
  threshold = 0.1,
  rootMargin = "0px",
  stepDuration = 0.35,
  blur = 10,
  distance = 50,
  effect = "blur",
  staggerFrom = "start",
  trigger = "view",
  loop = false,
  loopDelay = 2,
  color,
  fromColor,
  focusOnHover = false,
  onAnimationComplete,
}: BlurTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [phase, setPhase] = useState<"from" | "in" | "rest" | "out">(() =>
    trigger === "load" ? "in" : trigger === "hover" || trigger === "click" ? "rest" : "from",
  );
  const [initialPhase] = useState(phase);
  const [hoverWord, setHoverWord] = useState(-1);
  const canReplay = useRef(phase === "rest");
  const onDoneRef = useRef(onAnimationComplete);
  useEffect(() => {
    onDoneRef.current = onAnimationComplete;
  }, [onAnimationComplete]);

  const preset = useMemo(() => buildPreset(effect, direction, blur, distance), [effect, direction, blur, distance]);
  const finalStep = preset.steps[preset.steps.length - 1];
  const inKeyframes = useMemo(() => buildKeyframes(preset.from, [finalStep]), [preset.from, finalStep]);

  const stepCount = preset.steps.length + 1;
  const totalDur = stepDuration * (stepCount - 1);
  const staggerSec = Math.max(0, delay) / 1000;
  const exitDur = stepDuration * 1.3;
  const exitStagger = staggerSec * 0.4;

  const words = useMemo(() => text.split(" "), [text]);
  const tokens = useMemo(() => {
    const out: { word: number; content: string; key: string }[] = [];
    words.forEach((word, wi) => {
      const last = wi === words.length - 1;
      if (animateBy === "words") {
        out.push({ word: wi, content: last ? word : `${word}\u00A0`, key: `word-${wi}` });
        return;
      }
      Array.from(word).forEach((ch, ci) => out.push({ word: wi, content: ch, key: `char-${wi}-${ci}` }));
      if (!last) out.push({ word: wi, content: "\u00A0", key: `space-${wi}` });
    });
    return out;
  }, [words, animateBy]);

  const wordMap = useMemo(() => {
    const groups = words.map(() => [] as number[]);
    tokens.forEach((tk, i) => groups[tk.word].push(i));
    return groups;
  }, [words, tokens]);

  const order = useMemo(() => buildStaggerOrder(tokens.length, staggerFrom, text), [tokens.length, staggerFrom, text]);
  const maxIdx = order.reduce((acc, v) => Math.max(acc, v), 0);
  const settleMs = (totalDur * Math.max(1, preset.settle * 2.2) + maxIdx * staggerSec) * 1000;
  const outMs = (exitDur + maxIdx * exitStagger) * 1000;

  useEffect(() => {
    if (phase !== "from") return;
    if (trigger === "load") {
      queueMicrotask(() => setPhase("in"));
      return;
    }
    if (trigger === "hover" || trigger === "click") {
      queueMicrotask(() => setPhase("rest"));
      return;
    }
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setPhase((prev) => (prev === "from" ? "in" : prev));
          io.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [phase, trigger, threshold, rootMargin]);

  useEffect(() => {
    let timer = 0;
    if (phase === "in") {
      canReplay.current = false;
      timer = window.setTimeout(() => {
        canReplay.current = true;
        onDoneRef.current?.();
        if (loop) {
          timer = window.setTimeout(() => setPhase("out"), Math.max(0, loopDelay) * 1000);
        }
      }, settleMs);
    } else if (phase === "rest") {
      canReplay.current = true;
      if (loop) {
        timer = window.setTimeout(() => setPhase("out"), Math.max(0, loopDelay) * 1000);
      }
    } else if (phase === "out") {
      canReplay.current = false;
      timer = window.setTimeout(() => setPhase("in"), outMs);
    }
    return () => window.clearTimeout(timer);
  }, [phase, loop, loopDelay, settleMs, outMs]);

  const replay = () => {
    if (phase !== "out" && phase !== "from") setPhase("out");
  };

  const makeTransition = (ord: number): Transition => {
    const delaySec = ord * staggerSec;
    const base: Record<string, unknown> = { duration: totalDur, delay: delaySec, ease: preset.fade };
    if (preset.bounce === null) return base as Transition;
    const spring: Transition = { type: "spring", visualDuration: totalDur * preset.settle, bounce: preset.bounce, delay: delaySec };
    SPRING_KEYS.forEach((k) => {
      if (k in preset.from) base[k] = spring;
    });
    return base as Transition;
  };

  const animateTarget =
    phase === "in" ? inKeyframes : phase === "out" ? preset.exit : phase === "rest" ? finalStep : preset.from;
  const mutedColor = Boolean(fromColor) && (phase === "from" || phase === "out");
  const blurPx = Math.min(6, Math.max(2, blur * 0.3));
  const baseTokenStyle: CSSProperties = { display: "inline-block", willChange: "transform, filter, opacity" };

  return (
    <MotionConfig reducedMotion="user">
      <p
        ref={ref}
        className={className}
        style={{ display: "flex", flexWrap: "wrap", color, cursor: trigger === "click" ? "pointer" : undefined }}
        onPointerEnter={trigger === "hover" ? () => canReplay.current && replay() : undefined}
        onClick={trigger === "click" ? replay : undefined}
      >
        <span
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
            userSelect: "none",
          }}
        >
          {text}
        </span>
        {wordMap.map((idxs, wi) => {
          const dimmed = focusOnHover && hoverWord !== -1 && hoverWord !== wi;
          const wrapStyle: CSSProperties = focusOnHover
            ? {
                display: "inline-flex",
                filter: dimmed ? `blur(${blurPx}px)` : "blur(0px)",
                opacity: dimmed ? 0.3 : 1,
                transition: `filter 0.45s ${EASE_COLOR}, opacity 0.45s ${EASE_COLOR}`,
              }
            : { display: "inline-flex" };
          return (
            <span
              key={`word-${wi}`}
              style={wrapStyle}
              onPointerEnter={focusOnHover ? () => setHoverWord(wi) : undefined}
              onPointerLeave={focusOnHover ? () => setHoverWord(-1) : undefined}
            >
              {idxs.map((ti) => {
                const tk = tokens[ti];
                const ord = order[ti];
                const trans: Transition =
                  phase === "in"
                    ? makeTransition(ord)
                    : phase === "out"
                      ? { duration: exitDur, ease: preset.exitEase, delay: ord * exitStagger }
                      : { duration: 0 };
                const tkStyle: CSSProperties = fromColor
                  ? {
                      ...baseTokenStyle,
                      color: mutedColor ? fromColor : undefined,
                      transition:
                        phase === "in"
                          ? `color ${totalDur * 0.9}s ${EASE_COLOR} ${ord * staggerSec}s`
                          : phase === "out"
                            ? `color ${exitDur}s ${EASE_COLOR} ${ord * exitStagger}s`
                            : "none",
                    }
                  : baseTokenStyle;

                return (
                  <motion.span
                    key={tk.key}
                    aria-hidden="true"
                    style={tkStyle}
                    initial={initialPhase === "rest" ? false : (preset.from as Record<string, never>)}
                    animate={animateTarget as Record<string, never>}
                    transition={trans}
                  >
                    {tk.content}
                  </motion.span>
                );
              })}
            </span>
          );
        })}
      </p>
    </MotionConfig>
  );
}
