import { Compass } from "lucide-react";

export function AnalysisLoaderOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Analysing live routes and weather checkpoints"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="flex flex-col items-center rounded-3xl border border-white/40 bg-white/95 px-8 py-7 text-center shadow-2xl">
        <div className="relative grid size-24 place-items-center">
          <span
            className="absolute inset-0 animate-spin rounded-full border-4 border-[#116476]/20 border-t-[#003d4b] border-r-[#116476]"
            aria-hidden="true"
          />
          <span
            className="water-spiro-reverse absolute inset-2.5 rounded-full border-[3px] border-cyan-500/20 border-b-cyan-600 border-l-[#12335b]"
            aria-hidden="true"
          />
          <span
            className="absolute inset-5 animate-spin rounded-full border-2 border-amber-400/25 border-t-amber-500"
            aria-hidden="true"
          />
          <span className="grid size-10 place-items-center rounded-full bg-[#003d4b] text-white shadow-sm">
            <Compass className="size-5 animate-pulse" />
          </span>
        </div>

        <p className="mt-5 text-sm font-bold text-slate-900">Analysing live corridor</p>
        <p className="mt-1 max-w-xs text-xs text-slate-500">
          Calculating route alternatives, distance checkpoints, and 0–48h weather exposure…
        </p>
      </div>
    </div>
  );
}
