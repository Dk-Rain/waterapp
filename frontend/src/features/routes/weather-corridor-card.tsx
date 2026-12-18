import { CloudRain, CloudSnow, Wind } from "lucide-react";
import type { ReactNode } from "react";
import { RouteMap } from "@/features/routes/route-map";
import type { AnalysedRoute } from "@/lib/route-analysis";

type WeatherCorridorCardProps = {
  selectedRoute: AnalysedRoute | undefined;
  hour: number;
  onHourChange: (hour: number) => void;
};

export function WeatherCorridorCard({
  selectedRoute,
  hour,
  onHourChange,
}: WeatherCorridorCardProps) {
  const peakGust = selectedRoute
    ? Math.round(Math.max(...selectedRoute.checkpoints.map((point) => point.windGusts)))
    : null;
  const peakRain = selectedRoute
    ? Math.max(...selectedRoute.checkpoints.map((point) => point.rain))
    : null;
  const peakSnow = selectedRoute
    ? Math.max(...selectedRoute.checkpoints.map((point) => point.snow))
    : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#12335b] text-white shadow-xs">
            <Wind className="size-4" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Weather corridor</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              {selectedRoute
                ? `${selectedRoute.id} · ${Math.round(selectedRoute.distanceMiles)} mi · live route`
                : "Run analysis to load a live route corridor."}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-[#12335b] shadow-2xs">
          Forecast +{hour} hours
        </span>
      </div>
      <div className="grid gap-5 lg:grid-cols-[1fr_310px]">
        <div className="relative min-h-[340px] overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
          {selectedRoute ? <RouteMap route={selectedRoute} /> : <RouteMap />}
          <div className="absolute left-5 top-5 rounded-xl border border-slate-200/90 bg-white/95 px-3.5 py-2.5 text-xs shadow-sm backdrop-blur">
            <p className="font-semibold text-slate-800">
              {selectedRoute
                ? `${selectedRoute.id} · ${Math.round(selectedRoute.distanceMiles)} mi`
                : "No route selected"}
            </p>
            <p className="mt-0.5 text-slate-500">
              {selectedRoute
                ? `${selectedRoute.checkpoints.length} live weather checkpoints`
                : "Analyse a journey to begin"}
            </p>
          </div>
          <div className="absolute bottom-5 left-5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200/80 bg-white/95 px-3 py-1.5 text-xs shadow-sm backdrop-blur">
            <span className="text-emerald-700">● low</span>
            <span className="text-amber-600">● monitor</span>
            <span className="text-orange-600">● high</span>
            <span className="text-rose-700">● severe</span>
            <span className="text-rose-950">● no travel</span>
          </div>
        </div>
        <div className="flex flex-col justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <span className="grid size-7 place-items-center rounded-lg bg-[#003d4b] text-white">
                <Wind className="size-3.5" />
              </span>
              Current corridor outlook
            </h3>
            <div className="mt-3 space-y-3">
              <WeatherStatBox
                icon={<Wind className="size-4" />}
                iconTone="bg-[#116476] text-white rounded-full"
                label="Wind"
                value={peakGust !== null ? `${peakGust} mph peak gust` : "Awaiting analysis"}
                status={selectedRoute ? "Live" : "—"}
              />
              <WeatherStatBox
                icon={<CloudRain className="size-4" />}
                iconTone="bg-[#12335b] text-white rounded-xl"
                label="Rainfall"
                value={
                  peakRain !== null ? `${peakRain.toFixed(2)} in/hr peak` : "Awaiting analysis"
                }
                status={selectedRoute ? "Live" : "—"}
              />
              <WeatherStatBox
                icon={<CloudSnow className="size-4" />}
                iconTone="bg-sky-700 text-white rounded-xl"
                label="Snowfall"
                value={
                  peakSnow !== null ? `${peakSnow.toFixed(2)} in/hr peak` : "Awaiting analysis"
                }
                status={selectedRoute ? "Live" : "—"}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/85 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-600">Forecast window</span>
              <span className="rounded-full bg-[#003d4b]/10 px-2.5 py-0.5 font-bold text-[#003d4b]">
                +{hour}h
              </span>
            </div>
            <input
              aria-label="Forecast window hours"
              className="mt-3 w-full accent-[#003d4b]"
              type="range"
              min="0"
              max="48"
              value={hour}
              onChange={(event) => onHourChange(Number(event.target.value))}
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-slate-400">
              <span>Now</span>
              <span>+24h</span>
              <span>+48h</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WeatherStatBox({
  icon,
  iconTone,
  label,
  value,
  status,
}: {
  icon: ReactNode;
  iconTone: string;
  label: string;
  value: string;
  status: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs transition duration-200 hover:-translate-y-0.5 hover:border-[#116476]/30 hover:shadow-sm">
      <span className={`grid size-9 shrink-0 place-items-center ${iconTone}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <small className="block text-[11px] font-medium text-slate-500">{label}</small>
        <b className="block truncate text-sm text-slate-900">{value}</b>
      </span>
      <small className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
        {status}
      </small>
    </div>
  );
}
