import { Route as RouteIcon } from "lucide-react";
import { RISK_STYLES } from "@/features/dashboard/dashboard-data";
import type { AnalysedRoute } from "@/lib/route-analysis";

type RouteComparisonCardProps = {
  analyses: AnalysedRoute[];
  selectedIndex: number;
  recommendationReason: string;
  onSelectRoute: (index: number) => void;
};

export function RouteComparisonCard({
  analyses,
  selectedIndex,
  recommendationReason,
  onSelectRoute,
}: RouteComparisonCardProps) {
  const routeRows = analyses.map((item) => ({
    id: item.id,
    isRecommended: item.isRecommended,
    distance: `${Math.round(item.distanceMiles)} mi`,
    duration: `${Math.floor(item.durationMinutes / 60)}h ${Math.round(item.durationMinutes % 60)}m`,
    severe: `${Math.round(item.severeMiles + item.noTravelMiles)} mi`,
    highRisk: `${Math.round(item.highRiskMiles)} mi`,
    level: item.riskLevel,
  }));

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-[#116476] text-white shadow-xs">
            <RouteIcon className="size-4" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Live route comparison</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {recommendationReason ||
                "Ranked by fewest Severe miles, fewest High miles, lowest risk, and travel time."}
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-3 py-1.5 text-xs font-bold ${
            routeRows.length
              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70"
              : "bg-white text-slate-600 ring-1 ring-slate-200/80"
          }`}
        >
          {routeRows.length ? "SAFEST OPTION RANKED" : "AWAITING ANALYSIS"}
        </span>
      </div>

      {routeRows.length === 0 ? (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed border-slate-300/80 bg-white/75 p-7 text-sm text-slate-500 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#116476] shadow-2xs ring-1 ring-slate-200/70">
              <RouteIcon className="size-4" />
            </span>
            <p>
              Enter an origin and destination, then run analysis to retrieve live route and weather
              data.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {routeRows.map((item, index) => {
            const style = RISK_STYLES[item.level];
            const isSelected = selectedIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectRoute(index)}
                className={`group relative overflow-hidden rounded-2xl border p-5 text-left transition-all duration-300 ease-out hover:-translate-y-1 ${
                  isSelected
                    ? "water-route-selected border-[#116476]/50 bg-gradient-to-br from-[#f0f8fa] to-white ring-1 ring-[#116476]/25"
                    : "border-slate-200/90 bg-white shadow-2xs hover:border-[#116476]/35 hover:shadow-md"
                }`}
              >
                <div
                  className={`pointer-events-none absolute -right-5 -top-5 size-16 transition-transform duration-500 ${
                    index % 2 === 0
                      ? "rounded-full bg-cyan-100/60 group-hover:scale-125"
                      : "rotate-12 rounded-2xl border-2 border-[#116476]/15 bg-white/70 group-hover:rotate-45"
                  }`}
                  aria-hidden="true"
                />
                <div className="relative flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-900">
                    <span className="grid size-7 place-items-center rounded-lg bg-white shadow-2xs ring-1 ring-slate-200/80">
                      <i className={`inline-block size-2.5 rounded-full ${style.dot}`} />
                    </span>
                    {item.id}
                  </span>
                  {item.isRecommended && (
                    <span className="rounded-full bg-emerald-100/90 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                      BEST OPTION
                    </span>
                  )}
                </div>
                <div className="relative mt-4 grid grid-cols-2 gap-2 text-sm">
                  <MetricBox label="Distance" value={item.distance} />
                  <MetricBox label="Drive time" value={item.duration} />
                  <MetricBox label="Severe+" value={item.severe} />
                  <MetricBox label="High risk" value={item.highRisk} />
                </div>
                <div className="relative mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <span className="text-[11px] font-medium text-slate-500">Overall status</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                  >
                    {item.level}
                  </span>
                </div>
                <div
                  className={`relative mt-3 h-1 rounded-full transition-all duration-300 ${
                    isSelected
                      ? "w-16 bg-[#116476]"
                      : "w-8 bg-slate-200 group-hover:w-14 group-hover:bg-[#116476]/60"
                  }`}
                />
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-200/70 bg-white/85 px-2.5 py-2">
      <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <b className="mt-0.5 block text-sm font-bold text-slate-900 tabular-nums">{value}</b>
    </div>
  );
}
