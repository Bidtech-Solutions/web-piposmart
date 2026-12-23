"use client";

import { Children, useState, type ReactNode } from "react";

/** Di mobile menampilkan satu anak per tab; di desktop semua anak tampil (diatur CSS). */
export default function MobileTabs({
  label,
  tabs,
  children,
}: {
  label: string;
  tabs: string[];
  children: ReactNode;
}) {
  const [selected, setSelected] = useState(0);

  return (
    <div className="m-panes">
      <div className="m-tabs" role="group" aria-label={label}>
        {tabs.map((tab, idx) => (
          <button key={tab} type="button" aria-pressed={idx === selected} onClick={() => setSelected(idx)}>
            {tab}
          </button>
        ))}
      </div>
      {Children.toArray(children).map((child, idx) => (
        <div key={idx} className={idx === selected ? "m-pane m-on" : "m-pane"}>
          {child}
        </div>
      ))}
    </div>
  );
}
