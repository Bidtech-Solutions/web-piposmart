"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import type { Locale } from "@/i18n";
import { REPORTS_DATA_EN, REPORTS_DATA_ID } from "./siteData";

const REPORT_ICON = (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5h17l8 8v30a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" />
      <path d="M29 5v8h8M17 24h14M17 31h9" />
    </g>
  </svg>
);

export default function ReportsTabs({ locale }: { locale: Locale }) {
  const reports = locale === "en" ? REPORTS_DATA_EN : REPORTS_DATA_ID;
  const [selected, setSelected] = useState(0);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    const len = reports.length;
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") nextIdx = (idx + 1) % len;
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") nextIdx = (idx - 1 + len) % len;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = len - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setSelected(nextIdx);
      btnRefs.current[nextIdx]?.focus();
    }
  };

  const active = reports[selected];

  return (
    <div className="reports" data-reveal>
      <div className="rep-body">
        <div className="rep-tabs" role="tablist" aria-label={locale === "en" ? "Select report" : "Pilih laporan"}>
          {reports.map((item, idx) => {
            const isSelected = idx === selected;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`rep-tab-${item.id}`}
                className="rep-tab"
                aria-selected={isSelected}
                aria-controls="rep-panel"
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setSelected(idx)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
              >
                {REPORT_ICON}
                <span>{item.tab}</span>
              </button>
            );
          })}
        </div>

        <div
          className="rep-panel"
          role="tabpanel"
          id="rep-panel"
          tabIndex={0}
          aria-labelledby={`rep-tab-${active.id}`}
        >
          <div key={active.id} className="rep-fade">
            <div className="rep-kicker">{locale === "en" ? "Sample report" : "Contoh laporan"}</div>
            <h4>{active.title}</h4>
            <p className="rep-desc">{active.desc}</p>
            <div className="rep-sum">
              <span className="rep-num">{active.num}</span>
              <span className="rep-cap">{active.cap}</span>
            </div>
            <div className="rep-rows">
              {active.rows.map(([label, val, pct]) => (
                <div className="rep-row" key={label}>
                  <span className="ui-name">{label}</span>
                  <span className="rep-track">
                    <i style={{ width: `${pct}%` }} />
                  </span>
                  <span className="rep-val">{val}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
