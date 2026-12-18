import {
  ArrowLeftRight,
  CalendarDays,
  ClipboardList,
  MapPinned,
  Navigation,
  Weight,
} from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { MONITORED_CORRIDORS } from "@/features/dashboard/dashboard-data";
import type { CheckpointInterval } from "@/lib/route-analysis";

const INTERVAL_OPTIONS: CheckpointInterval[] = [10, 25, 50];

type JourneyDetailsCardProps = {
  origin: string;
  destination: string;
  departure: string;
  cargoWeight: string;
  checkpointInterval: CheckpointInterval;
  isAnalysing: boolean;
  analysisError: string | null;
  onOriginChange: (value: string) => void;
  onDestinationChange: (value: string) => void;
  onDepartureChange: (value: string) => void;
  onCargoWeightChange: (value: string) => void;
  onCheckpointIntervalChange: (interval: CheckpointInterval) => void;
  onSwapLocations: () => void;
  onSelectPreset: (origin: string, destination: string) => void;
  onRunAnalysis: () => void;
};

export function JourneyDetailsCard({
  origin,
  destination,
  departure,
  cargoWeight,
  checkpointInterval,
  isAnalysing,
  analysisError,
  onOriginChange,
  onDestinationChange,
  onDepartureChange,
  onCargoWeightChange,
  onCheckpointIntervalChange,
  onSwapLocations,
  onSelectPreset,
  onRunAnalysis,
}: JourneyDetailsCardProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onRunAnalysis();
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#003d4b] text-white shadow-xs">
            <ClipboardList className="size-4" />
          </span>
          <div>
            <h2 className="font-semibold text-slate-900">Journey details</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Enter origin, destination, departure time, and cargo weight to score route risk.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onSwapLocations}
          className="group inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-[#116476]/40 hover:text-[#003d4b]"
        >
          <ArrowLeftRight className="size-3.5 transition-transform duration-200 group-hover:rotate-180" />
          Swap origin & destination
        </button>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        <Field
          label="Origin"
          value={origin}
          onChange={onOriginChange}
          placeholder="e.g. Chicago, IL"
          icon={<Navigation className="size-4" />}
        />
        <Field
          label="Destination"
          value={destination}
          onChange={onDestinationChange}
          placeholder="e.g. Detroit, MI"
          icon={<MapPinned className="size-4" />}
        />
        <Field
          label="Departure"
          value={departure}
          onChange={onDepartureChange}
          placeholder="Departure date and time"
          type="datetime-local"
          icon={<CalendarDays className="size-4" />}
        />
        <Field
          label="Cargo weight"
          value={cargoWeight}
          onChange={onCargoWeightChange}
          placeholder="35,000 lb"
          icon={<Weight className="size-4" />}
        />
        <button
          type="submit"
          disabled={isAnalysing || !origin.trim() || !destination.trim()}
          className="inline-flex h-11 items-center justify-center gap-2 self-end rounded-xl bg-[#003d4b] px-4 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#116476] hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55"
        >
          Submit
        </button>
      </form>

      {analysisError && <p className="text-sm font-medium text-rose-700">{analysisError}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <span className="size-2 rounded-full bg-[#116476]" aria-hidden="true" />
          <b className="text-slate-700">Checkpoint spacing</b>
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-0.5">
            {INTERVAL_OPTIONS.map((interval) => (
              <button
                key={interval}
                type="button"
                onClick={() => onCheckpointIntervalChange(interval)}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
                  checkpointInterval === interval
                    ? "bg-[#003d4b] text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {interval} mi
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400">Quick fill:</span>
          {MONITORED_CORRIDORS.slice(0, 3).map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.origin, preset.destination)}
              className="rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:-translate-y-0.5 hover:border-[#116476] hover:text-[#003d4b]"
            >
              {preset.origin.split(",")[0]} → {preset.destination.split(",")[0]}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  icon,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: "text" | "datetime-local";
  icon: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-slate-500">{label}</span>
      <span className="flex h-11 items-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3 text-sm font-medium text-slate-700 shadow-2xs transition focus-within:border-[#116476] focus-within:ring-2 focus-within:ring-[#116476]/15">
        <span className="shrink-0 text-[#116476]">{icon}</span>
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:font-normal placeholder:text-slate-400"
        />
      </span>
    </label>
  );
}
