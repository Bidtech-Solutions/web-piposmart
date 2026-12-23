import { forwardRef } from "react";
import type { WasherCategory } from "./siteData";

export const MiniPhoneScreen = forwardRef<
  HTMLDivElement,
  { category: WasherCategory; active?: boolean }
>(({ category, active = false }, ref) => {
  const s = category.screen;
  return (
    <div ref={ref} className={`mp-screen${active ? " on" : ""}`}>
      <div className="mp-top">
        <b>{s.topLeft}</b>
        <span>{s.topRight}</span>
      </div>
      <div className="mp-hero">
        <small>{s.heroLabel}</small>
        <b>{s.heroValue}</b>
        <span>{s.heroSub}</span>
      </div>
      {s.bars && s.bars.length > 0 && (
        <div className="mp-bars">
          {s.bars.map((pct, i) => (
            <i key={i} style={{ height: `${pct}%` }} />
          ))}
        </div>
      )}
      <ul className="mp-rows">
        {s.rows.map((row) => (
          <li key={row.title}>
            <i>✓</i>
            <div>
              <b>{row.title}</b>
              <span>{row.sub}</span>
            </div>
          </li>
        ))}
      </ul>
      <span className="mp-chip">{s.chip}</span>
    </div>
  );
});

MiniPhoneScreen.displayName = "MiniPhoneScreen";

export function SingleMiniPhone({
  category,
  className = "mini-phone",
}: {
  category: WasherCategory;
  className?: string;
}) {
  return (
    <div className={className} aria-hidden="true">
      <div className="mini-screen">
        <MiniPhoneScreen category={category} active />
      </div>
    </div>
  );
}
