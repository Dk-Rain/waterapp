import {
  AlertTriangle,
  ArrowRight,
  CloudRain,
  Compass,
  Radio,
  Route as RouteIcon,
  ShieldCheck,
  Truck,
  Wind,
} from "lucide-react";
import type { ReactNode } from "react";
import type { AnalysedRoute } from "@/lib/route-analysis";
import {
  FLEET_VEHICLES,
  MONITORED_CORRIDORS,
  RISK_STYLES,
  riskLevelFromScore,
} from "./dashboard-data";

type OverviewViewProps = {
  analyses: AnalysedRoute[];
  origin: string;
  destination: string;
  onOpenRoutePlanner: () => void;
  onLaunchCorridor: (origin: string, destination: string) => void;
};

type KpiTone = "teal" | "navy" | "emerald" | "amber";

const KPI_TONES: Record<
  KpiTone,
  {
    cardHover: string;
    iconBox: string;
    circleBg: string;
    squareBorder: string;
    accentBar: string;
    badge: string;
  }
> = {
  teal: {
    cardHover: "hover:border-[#116476]/35 hover:shadow-[0_14px_30px_-14px_rgba(17,100,118,0.28)]",
    iconBox: "bg-[#116476] text-white shadow-sm shadow-[#116476]/25",
    circleBg: "bg-cyan-100/70",
    squareBorder: "border-[#116476]/15",
    accentBar: "bg-[#116476]",
    badge: "bg-cyan-50 text-[#116476]",
  },
  navy: {
    cardHover: "hover:border-[#12335b]/35 hover:shadow-[0_14px_30px_-14px_rgba(18,51,91,0.25)]",
    iconBox: "bg-[#12335b] text-white shadow-sm shadow-[#12335b]/25",
    circleBg: "bg-slate-200/70",
    squareBorder: "border-[#12335b]/15",
    accentBar: "bg-[#12335b]",
    badge: "bg-slate-100 text-[#12335b]",
  },
  emerald: {
    cardHover: "hover:border-emerald-300 hover:shadow-[0_14px_30px_-14px_rgba(16,185,129,0.24)]",
    iconBox: "bg-emerald-600 text-white shadow-sm shadow-emerald-600/25",
    circleBg: "bg-emerald-100/75",
    squareBorder: "border-emerald-500/15",
    accentBar: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700",
  },
  amber: {
    cardHover: "hover:border-orange-300 hover:shadow-[0_14px_30px_-14px_rgba(234,88,12,0.22)]",
    iconBox: "bg-orange-500 text-white shadow-sm shadow-orange-500/25",
    circleBg: "bg-orange-100/75",
    squareBorder: "border-orange-500/15",
    accentBar: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700",
  },
};

export function OverviewView({
  analyses,
  origin,
  destination,
  onOpenRoutePlanner,
  onLaunchCorridor,
}: OverviewViewProps) {
  const highOrSevereCorridors = MONITORED_CORRIDORS.filter(
    (item) => item.risk === "High" || item.risk === "Severe",
  ).length;
  const activeUnits = FLEET_VEHICLES.filter((unit) => unit.status === "En route").length;
  const latestRoute = analyses[0];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-slate-500">Operations dashboard</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Good morning, Lawrence
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-emerald-700 shadow-2xs">
            <span className="relative flex size-2.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-emerald-500" />
            </span>
            Weather data updated 4 min ago
          </p>
          <button
            type="button"
            onClick={onOpenRoutePlanner}
            className="group inline-flex items-center gap-2 rounded-xl bg-[#003d4b] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#116476] hover:shadow-md active:scale-[0.98]"
          >
            Open route planner
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          tone="teal"
          shape="square"
          icon={<Compass className="size-4" />}
          label="Monitored corridors"
          value={String(MONITORED_CORRIDORS.length)}
          tag="Interstate"
          detail="Active interstate freight lanes"
        />
        <KpiCard
          tone="navy"
          shape="circle"
          icon={<Truck className="size-4" />}
          label="Units en route"
          value={`${activeUnits} / ${FLEET_VEHICLES.length}`}
          tag="Fleet active"
          detail="Northstar Logistics fleet"
        />
        <KpiCard
          tone="emerald"
          shape="circle"
          icon={<Radio className="size-4" />}
          label="Live checkpoints"
          value={latestRoute ? String(latestRoute.checkpoints.length * analyses.length) : "20"}
          tag="Synced"
          detail={latestRoute ? "Synced from latest analysis" : "Live weather station feed"}
        />
        <KpiCard
          tone="amber"
          shape="square"
          icon={<AlertTriangle className="size-4" />}
          label="Weather advisories"
          value={String(highOrSevereCorridors)}
          tag="Attention"
          detail="Corridors requiring wind review"
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-[#003d4b] text-white shadow-xs">
                <RouteIcon className="size-4" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Corridor weather watch</h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Current wind gust and rainfall conditions across priority lanes.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenRoutePlanner}
              className="group inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-[#003d4b] transition hover:bg-[#003d4b] hover:text-white"
            >
              Plan custom route
              <ArrowRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>

          <div className="space-y-3">
            {MONITORED_CORRIDORS.map((corridor) => {
              const style = RISK_STYLES[corridor.risk];
              return (
                <div
                  key={corridor.id}
                  className="group flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/75 bg-slate-50/55 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#116476]/35 hover:bg-white hover:shadow-sm"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="relative grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200/80 bg-white shadow-2xs transition-transform duration-200 group-hover:scale-105">
                      <span className={`size-3 rounded-full ${style.dot}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {corridor.origin} → {corridor.destination}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
                        >
                          {corridor.risk}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {corridor.name} · {corridor.distanceLabel} · Unit {corridor.unitId}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 font-medium">
                      <Wind className="size-3.5 text-[#116476]" />
                      {corridor.windSummary}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-white px-2.5 py-1.5 font-medium">
                      <CloudRain className="size-3.5 text-[#12335b]" />
                      {corridor.precipSummary}
                    </span>
                    <button
                      type="button"
                      onClick={() => onLaunchCorridor(corridor.origin, corridor.destination)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#12335b] px-3.5 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:bg-[#116476] active:scale-[0.97]"
                    >
                      Analyse
                      <ArrowRight className="size-3 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-full bg-orange-500 text-white shadow-xs shadow-orange-500/25">
                <AlertTriangle className="size-4" />
              </span>
              <div>
                <h2 className="font-semibold text-slate-900">Active dispatch advisories</h2>
                <p className="text-xs text-slate-500">Updated from corridor checkpoints</p>
              </div>
            </div>
            <div className="mt-4 space-y-3">
              <div className="group relative overflow-hidden rounded-2xl border border-orange-200/70 bg-gradient-to-br from-orange-50/90 to-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="mt-1 size-2.5 shrink-0 rounded-sm bg-orange-500 transition-transform duration-200 group-hover:rotate-45" />
                  <div>
                    <p className="text-xs font-semibold text-orange-900">
                      I-80 Front Range · High crosswind watch
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Gusts reaching 41 mph between Denver and Cheyenne. Review flatbed loads above
                      35,000 lb before clearing Unit NL-512.
                    </p>
                  </div>
                </div>
              </div>
              <div className="group relative overflow-hidden rounded-2xl border border-amber-200/70 bg-gradient-to-br from-amber-50/85 to-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="mt-1 size-2.5 shrink-0 rounded-full bg-amber-500 transition-transform duration-200 group-hover:scale-125" />
                  <div>
                    <p className="text-xs font-semibold text-amber-900">
                      I-94 Great Lakes · Moderate gusts & showers
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Intermittent 24 mph gusts and wet pavement reported near eastern checkpoints.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="group relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#003d4b] via-[#0c5364] to-[#12335b] p-5 text-white shadow-md transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg">
            <div
              className="pointer-events-none absolute -right-8 -top-8 size-32 rounded-full bg-cyan-300/15 transition-transform duration-500 group-hover:scale-125"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-6 right-10 size-16 rotate-12 rounded-2xl border border-cyan-200/20 bg-white/5 transition-transform duration-500 group-hover:rotate-45"
              aria-hidden="true"
            />

            <div className="relative flex items-center gap-3">
              <span className="grid size-10 place-items-center rounded-xl bg-white/15 text-cyan-100 ring-1 ring-white/20 backdrop-blur-xs">
                <ShieldCheck className="size-5" />
              </span>
              <div>
                <h2 className="font-semibold text-white">Latest planner session</h2>
                <p className="text-xs text-cyan-100/80">
                  {latestRoute
                    ? `${origin} → ${destination}`
                    : "Ready to score a custom freight corridor"}
                </p>
              </div>
            </div>

            {latestRoute ? (
              <div className="relative mt-4 flex items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-xs ring-1 ring-white/15 backdrop-blur-xs">
                <div>
                  <p className="font-semibold text-white">
                    {latestRoute.id} · {Math.round(latestRoute.distanceMiles)} mi
                  </p>
                  <p className="mt-0.5 text-cyan-100/80">
                    Risk: {riskLevelFromScore(latestRoute.averageRisk)} ·{" "}
                    {latestRoute.checkpoints.length} checkpoints
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onOpenRoutePlanner}
                  className="rounded-lg bg-white px-3 py-1.5 font-semibold text-[#003d4b] transition hover:bg-cyan-50"
                >
                  View routes
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenRoutePlanner}
                className="relative mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#003d4b] shadow-sm transition-all duration-200 hover:bg-cyan-50 active:scale-[0.98]"
              >
                Launch route planner
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  tone,
  shape,
  icon,
  label,
  value,
  tag,
  detail,
}: {
  tone: KpiTone;
  shape: "circle" | "square";
  icon: ReactNode;
  label: string;
  value: string;
  tag: string;
  detail: string;
}) {
  const styles = KPI_TONES[tone];
  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition-all duration-300 ease-out hover:-translate-y-1 ${styles.cardHover}`}
    >
      <div
        className={`pointer-events-none absolute -right-5 -top-5 size-20 transition-transform duration-500 ease-out ${
          shape === "circle"
            ? `rounded-full ${styles.circleBg} group-hover:scale-125`
            : `rotate-12 rounded-2xl border-2 ${styles.squareBorder} bg-slate-50/80 group-hover:rotate-45 group-hover:scale-110`
        }`}
        aria-hidden="true"
      />
      <div className="relative flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">{label}</span>
        <span
          className={`grid size-9 place-items-center transition-transform duration-300 group-hover:scale-110 ${
            shape === "circle" ? "rounded-full" : "rounded-xl"
          } ${styles.iconBox}`}
        >
          {icon}
        </span>
      </div>
      <div className="relative mt-3 flex items-baseline justify-between gap-2">
        <p className="text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</p>
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles.badge}`}>
          {tag}
        </span>
      </div>
      <p className="relative mt-1.5 text-xs text-slate-500">{detail}</p>
      <div
        className={`relative mt-4 h-1 w-10 rounded-full transition-all duration-300 group-hover:w-16 ${styles.accentBar}`}
      />
    </div>
  );
}
