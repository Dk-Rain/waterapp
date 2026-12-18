import { BarChart3, Maximize2, ShieldAlert } from "lucide-react";
import type { RiskLevel } from "@/features/dashboard/dashboard-data";
import { RiskIndicatorCircle } from "@/features/routes/risk-indicator-circle";
import { RiskTrendChart } from "@/features/routes/risk-trend-chart";
import type { AnalysedRoute } from "@/lib/route-analysis";

const ADVISORY_TONES: Record<RiskLevel, { box: string; dot: string; title: string }> = {
  Low: {
    box: "border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 to-white",
    dot: "bg-emerald-500",
    title: "text-emerald-900",
  },
  Moderate: {
    box: "border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white",
    dot: "bg-amber-500",
    title: "text-amber-900",
  },
  High: {
    box: "border-orange-200/80 bg-gradient-to-br from-orange-50/90 to-white",
    dot: "bg-orange-500",
    title: "text-orange-900",
  },
  Severe: {
    box: "border-rose-200/80 bg-gradient-to-br from-rose-50/90 to-white",
    dot: "bg-rose-600",
    title: "text-rose-900",
  },
  "No Travel": {
    box: "border-rose-300 bg-gradient-to-br from-rose-100/90 to-white",
    dot: "bg-rose-950",
    title: "text-rose-950",
  },
};

type RouteRiskCardProps = {
  selectedRoute: AnalysedRoute | undefined;
  cargoWeight: string;
  onOpenAdvisoryReport: () => void;
};

export function RouteRiskCard({
  selectedRoute,
  cargoWeight,
  onOpenAdvisoryReport,
}: RouteRiskCardProps) {
  const peakGust = selectedRoute
    ? Math.round(Math.max(...selectedRoute.checkpoints.map((point) => point.windGusts)))
    : null;
  const peakRain = selectedRoute
    ? Math.max(...selectedRoute.checkpoints.map((point) => point.rain))
    : null;
  const peakSnow = selectedRoute
    ? Math.max(...selectedRoute.checkpoints.map((point) => point.snow))
    : null;
  const triggeredRule = selectedRoute?.checkpoints.find(
    (point) => point.loadRuleTriggered,
  )?.loadRuleTriggered;
  const selectedLevel = selectedRoute ? selectedRoute.riskLevel : null;
  const advisoryTone = selectedLevel ? ADVISORY_TONES[selectedLevel] : null;

  const advisoryText = (() => {
    if (!selectedRoute) {
      return "Advisories appear after live weather checkpoints are analysed.";
    }
    if (selectedLevel === "No Travel") {
      return `${triggeredRule ? `${triggeredRule}. ` : ""}Hold dispatch on ${selectedRoute.id} for ${cargoWeight || "this"} load until conditions ease.`;
    }
    if (selectedLevel === "Severe") {
      return `${triggeredRule ? `${triggeredRule}. ` : ""}Severe conditions on ${selectedRoute.id} (${peakGust ?? 0} mph gusts, ${peakSnow?.toFixed(2) ?? "0.00"} in/hr snow). Consider an alternate route.`;
    }
    if (selectedLevel === "High" || selectedLevel === "Moderate") {
      return `Monitor crosswinds up to ${peakGust ?? 0} mph and ${peakRain?.toFixed(2) ?? "0.00"} in/hr rain along ${selectedRoute.id} before dispatching ${cargoWeight || "cargo"}.`;
    }
    return `Clear operating window on ${selectedRoute.id} for ${cargoWeight || "configured"} cargo. Peak gusts stay near ${peakGust ?? 0} mph.`;
  })();

  return (
    <section className="relative space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500 text-white shadow-xs shadow-amber-500/25">
            <BarChart3 className="size-4" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Route risk</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Live weather exposure across route checkpoints
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <RiskIndicatorCircle activeLevel={selectedLevel} />
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
              selectedRoute
                ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70"
                : "bg-white text-slate-500 ring-1 ring-slate-200/80"
            }`}
          >
            {selectedRoute ? "LIVE RISK" : "NO LIVE DATA"}
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm">
        {selectedRoute ? (
          <RiskTrendChart checkpoints={selectedRoute.checkpoints} />
        ) : (
          <RiskTrendChart />
        )}
      </div>

      <div
        className={`rounded-2xl border p-4 shadow-sm transition-all duration-300 ${
          advisoryTone
            ? advisoryTone.box
            : "border-slate-200/80 bg-gradient-to-br from-slate-50 to-white"
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span
            className={`mt-1 size-2.5 shrink-0 rounded-sm ${
              advisoryTone ? advisoryTone.dot : "bg-[#116476]"
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b
                className={`flex items-center gap-1.5 text-xs uppercase tracking-wider ${
                  advisoryTone ? advisoryTone.title : "text-slate-600"
                }`}
              >
                <ShieldAlert className="size-3.5" />
                Load advisory
              </b>
              {selectedRoute && (
                <button
                  type="button"
                  onClick={onOpenAdvisoryReport}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#003d4b] transition hover:border-[#116476]/40 hover:text-[#116476]"
                >
                  <Maximize2 className="size-3" />
                  Full report
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-5 text-slate-600">{advisoryText}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
