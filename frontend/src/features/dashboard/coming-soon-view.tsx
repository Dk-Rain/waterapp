import { ArrowRight, Clock } from "lucide-react";
import type { ReactNode } from "react";

type ComingSoonViewProps = {
  title: string;
  icon: ReactNode;
  onOpenRoutePlanner: () => void;
};

export function ComingSoonView({ title, icon, onOpenRoutePlanner }: ComingSoonViewProps) {
  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>

      <section className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-sm">
        <div
          className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-cyan-50/80 transition-transform duration-500 group-hover:scale-110"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-8 -left-8 size-28 rotate-12 rounded-2xl border-2 border-[#116476]/10 bg-slate-50/70 transition-transform duration-500 group-hover:rotate-45"
          aria-hidden="true"
        />

        <div className="relative mx-auto flex max-w-md flex-col items-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-[#003d4b] text-white shadow-md shadow-[#003d4b]/20">
            {icon}
          </span>

          <span className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
            <Clock className="size-3.5" />
            Coming soon
          </span>

          <h2 className="mt-3 text-lg font-bold text-slate-900">{title} is coming soon</h2>

          <button
            type="button"
            onClick={onOpenRoutePlanner}
            className="group/btn mt-6 inline-flex items-center gap-2 rounded-xl bg-[#003d4b] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#116476]"
          >
            Open route planner
            <ArrowRight className="size-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5" />
          </button>
        </div>
      </section>
    </div>
  );
}
