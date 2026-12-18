import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { useState } from "react";

export function SettingsView() {
  const [gustThreshold, setGustThreshold] = useState("40");
  const [rainThreshold, setRainThreshold] = useState("0.25");
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div>
        <p className="text-sm font-medium text-slate-500">Workspace configuration</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Configure weather checkpoint thresholds and advisory alerts for Northstar Logistics.
        </p>
      </div>

      <section className="max-w-2xl rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Advisory alert thresholds</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">
              High wind gust threshold (mph)
            </span>
            <input
              value={gustThreshold}
              onChange={(event) => {
                setGustThreshold(event.target.value);
                setSaved(false);
              }}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-800 outline-none focus:border-[#116476] focus:ring-2 focus:ring-[#116476]/15"
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-slate-500">
              Heavy rainfall threshold (in/hr)
            </span>
            <input
              value={rainThreshold}
              onChange={(event) => {
                setRainThreshold(event.target.value);
                setSaved(false);
              }}
              className="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-medium text-slate-800 outline-none focus:border-[#116476] focus:ring-2 focus:ring-[#116476]/15"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {saved ? (
              <>
                <CheckCircle2 className="size-4 text-emerald-600" />
                <span className="font-medium text-emerald-700">Preferences saved</span>
              </>
            ) : (
              <>
                <AlertTriangle className="size-4 text-slate-400" />
                <span>Applied to route checkpoint risk scoring</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSaved(true)}
            className="rounded-xl bg-[#12335b] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0d294b]"
          >
            Save thresholds
          </button>
        </div>
      </section>
    </div>
  );
}
