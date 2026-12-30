"use client";

import { useState } from "react";

import SpotlightCard from "./react-bits/SpotlightCard";
import type { PackagePlan } from "./siteData";

type PlanTier = "basic" | "business" | "pro";

function getPlanTier(name: string, idx: number): PlanTier {
  const n = name.toLowerCase();
  if (n.includes("basic")) return "basic";
  if (n.includes("busi")) return "business";
  if (n.includes("pro")) return "pro";
  return (["basic", "business", "pro"] as const)[idx % 3];
}

const TIER_SPOTLIGHT: Record<PlanTier, string> = {
  basic: "#ff7847",
  business: "#fbbf24",
  pro: "#c084fc",
};

export default function PackageCards({ plans }: { plans: PackagePlan[] }) {
  const [selected, setSelected] = useState(() => Math.max(0, plans.findIndex((p) => p.featured)));

  return (
    <div className="paket">
      {/* Hanya tampil di mobile: satu paket per tampilan. */}
      <div className="m-tabs">
        {plans.map((plan, idx) => (
          <button key={plan.name} type="button" aria-pressed={idx === selected} onClick={() => setSelected(idx)}>
            {plan.name}
          </button>
        ))}
      </div>
      {plans.map((plan, idx) => {
        const tier = getPlanTier(plan.name, idx);
        return (
          <article
            key={plan.name}
            className={`has-spot tier-${tier}${plan.featured ? " unggulan" : ""}${idx === selected ? " m-on" : ""}`}
          >
            <SpotlightCard
              className="paket-spot"
              theme="light"
              spotlightColor={TIER_SPOTLIGHT[tier]}
              intensity={0.85}
              spotlightSize={320}
              softness={0.85}
              borderGlow={0.55}
              proximity={70}
              smoothing={0.35}
              ambient={false}
              flare={false}
              grain={0}
            >
            <div className="paket-inner">
              <div className="paket-head">
                <div className="paket-title-row">
                  <h3>{plan.name}</h3>
                  {plan.featured && <span className="paket-badge">Paling Populer</span>}
                </div>
                <p className="per">{plan.subtitle}</p>
                <div className="coret">{plan.strikePrice}</div>
                <div className="nominal">
                  {plan.price} <span>{plan.period}</span>
                </div>
                <p className="setara">{plan.monthlyEq}</p>
              </div>
              <div className="paket-body">
                <ul className="paket-list">
                  {plan.bullets.map((line) => (
                    <li key={line}>
                      <i aria-hidden="true">✓</i>
                      {line}
                    </li>
                  ))}
                </ul>
                <a href={plan.waHref} target="_blank" rel="noopener noreferrer">
                  {plan.ctaLabel}
                </a>
              </div>
            </div>
          </SpotlightCard>
        </article>
        );
      })}
    </div>
  );
}
