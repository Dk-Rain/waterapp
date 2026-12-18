import { Info, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { RiskLevel } from "@/features/dashboard/dashboard-data";

type RiskIndicatorItem = {
  level: RiskLevel;
  thresholds: string;
  detail: string;
  dotColor: string;
  pillColor: string;
};

const RISK_INDICATORS: RiskIndicatorItem[] = [
  {
    level: "Low",
    thresholds: "<25 mph · <0.10 rain · <0.5 snow",
    detail: "Normal operations",
    dotColor: "bg-emerald-500",
    pillColor: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
  },
  {
    level: "Moderate",
    thresholds: "25–34 mph · 0.10–0.25 rain · 0.5–1.0 snow",
    detail: "Monitor conditions",
    dotColor: "bg-amber-400",
    pillColor: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
  },
  {
    level: "High",
    thresholds: "35–44 mph · 0.25–0.50 rain · 1.0–2.0 snow",
    detail: "Dispatch review needed",
    dotColor: "bg-orange-500",
    pillColor: "bg-orange-50 text-orange-700 ring-1 ring-orange-200/70",
  },
  {
    level: "Severe",
    thresholds: "45–54 mph · 0.50–1.00 rain · 2.0–3.0 snow",
    detail: "Consider alternate route",
    dotColor: "bg-rose-600",
    pillColor: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70",
  },
  {
    level: "No Travel",
    thresholds: "≥55 mph · >1.00 rain · >3.0 snow",
    detail: "Hold dispatch · Load rule override",
    dotColor: "bg-rose-950",
    pillColor: "bg-rose-950 text-white",
  },
];

export function RiskIndicatorCircle({ activeLevel }: { activeLevel: RiskLevel | null }) {
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isOpen = hovered || pinned;

  useEffect(() => {
    if (!pinned) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setPinned(false);
        setHovered(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [pinned]);

  return (
    <div
      ref={containerRef}
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        if (!pinned) setHovered(false);
      }}
    >
      <button
        type="button"
        onClick={() => setPinned((prev) => !prev)}
        aria-label="Risk reading indicators"
        aria-expanded={isOpen}
        className={`risk-indicator-ring group relative grid size-8 place-items-center rounded-full p-[2.5px] transition-all duration-300 ${
          isOpen ? "scale-110 shadow-md" : "hover:scale-105"
        }`}
      >
        {!isOpen && (
          <span
            className="pointer-events-none absolute -inset-1 animate-ping rounded-full bg-amber-400/30"
            aria-hidden="true"
          />
        )}
        <span className="relative grid size-full place-items-center rounded-full bg-white text-[#003d4b]">
          <Info className="size-3.5 transition-transform duration-300 group-hover:rotate-12" />
        </span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-[calc(100%+10px)] z-30 w-80 origin-top-right rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xl animate-in fade-in zoom-in-95 duration-200">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div>
              <p className="text-xs font-bold text-slate-900">Risk reading indicator</p>
              <p className="text-[11px] text-slate-400">
                {pinned ? "Pinned open · click to close" : "Click circle to keep open"}
              </p>
            </div>
            {pinned && (
              <button
                type="button"
                onClick={() => {
                  setPinned(false);
                  setHovered(false);
                }}
                aria-label="Close indicator guide"
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="mt-2.5 space-y-2">
            {RISK_INDICATORS.map((item) => {
              const isActive = activeLevel === item.level;
              return (
                <div
                  key={item.level}
                  className={`rounded-xl px-2.5 py-2 transition ${
                    isActive ? "bg-slate-100/90 ring-1 ring-slate-200" : "bg-slate-50/60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`size-2.5 shrink-0 rounded-full ${item.dotColor}`} />
                      <p className="text-xs font-semibold text-slate-900">{item.level}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${item.pillColor}`}
                    >
                      {item.detail}
                    </span>
                  </div>
                  <p className="mt-1 pl-4 text-[10px] text-slate-500">{item.thresholds}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-2.5 rounded-xl border border-slate-200/70 bg-slate-50/80 px-2.5 py-2 text-[10px] leading-4 text-slate-600">
            <b className="text-slate-800">Load rules:</b> ≥55 mph → No Travel · 45–54 mph + &gt;30k
            lb → No Travel · 35–44 mph + &gt;40k lb → Severe
          </div>
        </div>
      )}
    </div>
  );
}
