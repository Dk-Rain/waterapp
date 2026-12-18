import { Route } from "lucide-react";

export function AnalysisLoaderOverlay({ visible }: { visible: boolean }) {
  if (!visible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Analysing live routes and weather checkpoints"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-slate-200 bg-white px-7 py-8 text-center shadow-xl">
        <div className="relative grid size-16 place-items-center" aria-hidden="true">
          <span className="absolute inset-0 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#003d4b]" />
          <span className="grid size-9 place-items-center rounded-lg bg-[#003d4b] text-white">
            <Route className="size-4" />
          </span>
        </div>
        <p className="mt-5 text-sm font-semibold text-slate-900">Analysing route</p>
        <p className="mt-1 text-xs leading-5 text-slate-500">
          Retrieving routes and checking weather conditions.
        </p>
      </div>
    </div>
  );
}
