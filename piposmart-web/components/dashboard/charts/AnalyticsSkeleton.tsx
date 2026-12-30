"use client";

export function AnalyticsSkeleton({
  cards = 4,
  withChart = true,
  withTable = true,
}: {
  cards?: number;
  withChart?: boolean;
  withTable?: boolean;
}) {
  return (
    <div className="animate-pulse space-y-5" aria-busy="true" aria-label="Memuat data analitik">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-5">
            <div className="flex items-center justify-between">
              <div className="h-3 w-24 rounded-md bg-slate-200/80" />
              <div className="h-8 w-8 rounded-xl bg-slate-100" />
            </div>
            <div className="mt-4 h-7 w-36 rounded-lg bg-slate-200" />
            <div className="mt-2 h-3 w-28 rounded-md bg-slate-100" />
          </div>
        ))}
      </div>

      {withChart && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-8">
            <div className="h-4 w-44 rounded-md bg-slate-200" />
            <div className="mt-2 h-3 w-64 rounded-md bg-slate-100" />
            <div className="mt-6 h-60 w-full rounded-xl bg-slate-100" />
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 lg:col-span-4">
            <div className="h-4 w-36 rounded-md bg-slate-200" />
            <div className="mx-auto mt-8 h-40 w-40 rounded-full border-[18px] border-slate-100" />
          </div>
        </div>
      )}

      {withTable && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5">
          <div className="h-4 w-40 rounded-md bg-slate-200" />
          <div className="mt-4 space-y-3">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-9 w-full rounded-lg bg-slate-100/90" />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
