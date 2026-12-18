import { Maximize2, Minimize2, X } from "lucide-react";
import { useEffect } from "react";
import { RISK_STYLES, type RiskLevel } from "@/features/dashboard/dashboard-data";
import type { AnalysedRoute, CheckpointInterval } from "@/lib/route-analysis";

export type AdvisoryModalMode = "closed" | "open" | "minimized";

const ACCENT_BORDER: Record<RiskLevel, string> = {
  Low: "border-l-emerald-600",
  Moderate: "border-l-amber-500",
  High: "border-l-orange-500",
  Severe: "border-l-rose-600",
  "No Travel": "border-l-rose-950",
};

type LoadAdvisoryModalProps = {
  mode: AdvisoryModalMode;
  selectedRoute: AnalysedRoute | undefined;
  origin: string;
  destination: string;
  departure: string;
  cargoWeight: string;
  checkpointInterval: CheckpointInterval;
  hour: number;
  recommendationReason: string;
  onMinimize: () => void;
  onExpand: () => void;
  onClose: () => void;
};

export function LoadAdvisoryModal({
  mode,
  selectedRoute,
  origin,
  destination,
  departure,
  cargoWeight,
  checkpointInterval,
  hour,
  recommendationReason,
  onMinimize,
  onExpand,
  onClose,
}: LoadAdvisoryModalProps) {
  useEffect(() => {
    if (mode !== "open") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onMinimize();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, onMinimize]);

  if (!selectedRoute || mode === "closed") return null;

  const levelStyle = RISK_STYLES[selectedRoute.riskLevel];
  const peakGust = Math.round(
    Math.max(...selectedRoute.checkpoints.map((point) => point.windGusts)),
  );
  const peakSustained = Math.round(
    Math.max(...selectedRoute.checkpoints.map((point) => point.windSpeed)),
  );
  const peakRain = Math.max(...selectedRoute.checkpoints.map((point) => point.rain));
  const peakSnow = Math.max(...selectedRoute.checkpoints.map((point) => point.snow));
  const triggeredRule = selectedRoute.checkpoints.find(
    (point) => point.loadRuleTriggered,
  )?.loadRuleTriggered;

  const worstWindLevel = worstTier(selectedRoute.checkpoints.map((point) => point.windLevel));
  const worstRainLevel = worstTier(selectedRoute.checkpoints.map((point) => point.rainLevel));
  const worstSnowLevel = worstTier(selectedRoute.checkpoints.map((point) => point.snowLevel));

  const summaryHeadline = (() => {
    if (selectedRoute.riskLevel === "No Travel") {
      return `Dispatch Hold — ${selectedRoute.id} exceeds safe operating limits for ${cargoWeight || "configured"} cargo.`;
    }
    if (selectedRoute.riskLevel === "Severe") {
      return `Severe Exposure — Consider alternate routing for ${cargoWeight || "configured"} cargo on ${selectedRoute.id}.`;
    }
    if (selectedRoute.riskLevel === "High" || selectedRoute.riskLevel === "Moderate") {
      return `Advisory Caution — Monitor corridor weather along ${selectedRoute.id} for ${cargoWeight || "configured"} cargo.`;
    }
    return `Clear operating window on ${selectedRoute.id} for ${cargoWeight || "configured"} cargo. Peak gusts stay near ${peakGust} mph.`;
  })();

  if (mode === "minimized") {
    return (
      <div className="fixed bottom-5 right-5 z-40 flex items-center gap-4 rounded-xl border border-slate-300 bg-white px-4 py-2.5 shadow-lg">
        <div className="flex items-center gap-2.5">
          <span className={`size-2 shrink-0 rounded-full ${levelStyle.dot}`} aria-hidden="true" />
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Load Advisory · {selectedRoute.id} ({selectedRoute.riskLevel})
            </p>
            <p className="text-[11px] text-slate-500">
              {origin} → {destination} · +{hour}h
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
          <button
            type="button"
            onClick={onExpand}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#003d4b] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#116476]"
          >
            <Maximize2 className="size-3.5" />
            Expand
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close minimized advisory"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-advisory-report-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-slate-300 bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-[#003d4b]" />

        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#003d4b]">
                Northstar Logistics · Dispatch Operations
              </span>
              <span
                className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${levelStyle.badge}`}
              >
                {selectedRoute.riskLevel}
              </span>
            </div>
            <h2
              id="load-advisory-report-title"
              className="mt-1 text-lg font-bold tracking-tight text-slate-900"
            >
              Full Load Advisory Report
            </h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onMinimize}
              aria-label="Minimize load advisory report"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Minimize2 className="size-3.5" />
              Minimize
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close load advisory report"
              className="rounded-lg border border-transparent p-1.5 text-slate-500 transition hover:border-slate-200 hover:bg-slate-50 hover:text-slate-800"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-2 divide-y divide-slate-200 border-b border-slate-200 bg-slate-50/70 text-xs sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          <MetaCell label="Corridor" value={`${origin} → ${destination}`} />
          <MetaCell label="Selected route" value={selectedRoute.id} />
          <MetaCell label="Departure" value={departure || "Scheduled"} />
          <MetaCell label="Cargo weight" value={cargoWeight || "35,000 lb"} />
          <MetaCell label="Window / Spacing" value={`+${hour}h · ${checkpointInterval} mi`} />
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5">
          <section
            className={`border border-slate-200 border-l-4 ${ACCENT_BORDER[selectedRoute.riskLevel]} bg-slate-50/40 px-4 py-3.5`}
          >
            <p className="text-sm font-semibold text-slate-900">{summaryHeadline}</p>
            {recommendationReason && (
              <p className="mt-1 text-xs leading-5 text-slate-600">{recommendationReason}</p>
            )}
          </section>

          <section className="grid grid-cols-2 divide-y divide-slate-200 border border-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
            <KpiCell
              label="Total distance"
              value={`${Math.round(selectedRoute.distanceMiles)} mi`}
            />
            <KpiCell
              label="Est. drive time"
              value={`${Math.floor(selectedRoute.durationMinutes / 60)}h ${Math.round(selectedRoute.durationMinutes % 60)}m`}
            />
            <KpiCell
              label="Severe+ miles"
              value={`${(selectedRoute.severeMiles + selectedRoute.noTravelMiles).toFixed(1)} mi`}
            />
            <KpiCell
              label="Average risk"
              value={`${Math.round(selectedRoute.averageRisk * 100)}%`}
            />
          </section>

          <section>
            <h3 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Weather & Load Compliance Summary
            </h3>
            <div className="overflow-hidden border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Parameter</th>
                    <th className="px-4 py-2.5">Measured Peak</th>
                    <th className="px-4 py-2.5">Rule / Assessment</th>
                    <th className="px-4 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Wind exposure</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">
                      {peakGust} mph peak gusts ({peakSustained} mph sustained)
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">Corridor peak gust evaluation</td>
                    <td className="px-4 py-2.5 text-right">
                      <StatusText level={worstWindLevel} />
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Rainfall rate</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">
                      {peakRain.toFixed(2)} in/hr
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">Hourly precipitation rate</td>
                    <td className="px-4 py-2.5 text-right">
                      <StatusText level={worstRainLevel} />
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Snowfall rate</td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">
                      {peakSnow.toFixed(2)} in/hr
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">Hourly accumulation rate</td>
                    <td className="px-4 py-2.5 text-right">
                      <StatusText level={worstSnowLevel} />
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      Cargo load validation
                    </td>
                    <td className="px-4 py-2.5 font-mono text-slate-700">
                      {cargoWeight || "35,000 lb"}
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {triggeredRule || "No load-weight wind restriction triggered"}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span
                        className={`font-semibold ${triggeredRule ? "text-rose-700" : "text-emerald-700"}`}
                      >
                        {triggeredRule ? "Restricted" : "Cleared"}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Checkpoint Weather Breakdown ({selectedRoute.checkpoints.length} Checkpoints)
              </h3>
              <span className="text-[11px] text-slate-500">
                Interval: {checkpointInterval} miles
              </span>
            </div>
            <div className="max-h-56 overflow-y-auto border border-slate-200">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3.5 py-2">Mile</th>
                    <th className="px-3.5 py-2">Coordinates</th>
                    <th className="px-3.5 py-2 text-right">Wind Gust</th>
                    <th className="px-3.5 py-2 text-right">Rain</th>
                    <th className="px-3.5 py-2 text-right">Snow</th>
                    <th className="px-3.5 py-2 text-right">Risk</th>
                    <th className="px-3.5 py-2 text-right">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {selectedRoute.checkpoints.map((cp) => (
                    <tr key={cp.sequence} className="odd:bg-white even:bg-slate-50/40">
                      <td className="px-3.5 py-2 font-mono font-semibold text-slate-800">
                        {cp.mileMarker.toFixed(1)} mi
                      </td>
                      <td className="px-3.5 py-2 font-mono text-slate-500">
                        {cp.coordinate[1].toFixed(2)}, {cp.coordinate[0].toFixed(2)}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-slate-700">
                        {Math.round(cp.windGusts)} mph
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-slate-700">
                        {cp.rain.toFixed(2)} in/hr
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono text-slate-700">
                        {cp.snow.toFixed(2)} in/hr
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono font-semibold text-slate-800">
                        {Math.round(cp.risk * 100)}%
                      </td>
                      <td className="px-3.5 py-2 text-right">
                        <StatusText level={cp.riskLevel} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Close
          </button>
          <button
            type="button"
            onClick={onMinimize}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#003d4b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#116476]"
          >
            <Minimize2 className="size-3.5" />
            Minimize
          </button>
        </footer>
      </div>
    </div>
  );
}

const TIER_ORDER: Record<RiskLevel, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
  "No Travel": 4,
};

function worstTier(levels: RiskLevel[]): RiskLevel {
  return levels.reduce(
    (worst, current) => (TIER_ORDER[current] > TIER_ORDER[worst] ? current : worst),
    "Low" as RiskLevel,
  );
}

function MetaCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-4 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 truncate font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function KpiCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-4 py-3">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 font-mono text-base font-bold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}

function StatusText({ level }: { level: RiskLevel }) {
  const style = RISK_STYLES[level];
  return <span className={`font-semibold ${style.text}`}>{level}</span>;
}
