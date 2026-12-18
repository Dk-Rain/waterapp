import {
  ArrowRight,
  Compass,
  LayoutDashboard,
  MapPin,
  Route as RouteIcon,
  Search,
  Truck,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnalysedRoute } from "@/lib/route-analysis";
import {
  FLEET_VEHICLES,
  MONITORED_CORRIDORS,
  NAV_ITEMS,
  RISK_STYLES,
  riskLevelFromScore,
  type DashboardView,
} from "./dashboard-data";

type CommandSearchBarProps = {
  analyses: AnalysedRoute[];
  onNavigate: (view: DashboardView) => void;
  onSelectCorridor: (origin: string, destination: string) => void;
  onSelectAnalysedRoute: (index: number) => void;
};

export function CommandSearchBar({
  analyses,
  onNavigate,
  onSelectCorridor,
  onSelectAnalysedRoute,
}: CommandSearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const normalized = query.trim().toLowerCase();

  const matchingViews = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) =>
          !normalized ||
          item.view.toLowerCase().includes(normalized) ||
          item.description.toLowerCase().includes(normalized),
      ),
    [normalized],
  );

  const matchingCorridors = useMemo(
    () =>
      MONITORED_CORRIDORS.filter(
        (corridor) =>
          !normalized ||
          corridor.name.toLowerCase().includes(normalized) ||
          corridor.origin.toLowerCase().includes(normalized) ||
          corridor.destination.toLowerCase().includes(normalized) ||
          corridor.unitId.toLowerCase().includes(normalized),
      ),
    [normalized],
  );

  const matchingRoutes = useMemo(
    () =>
      analyses
        .map((route, index) => ({ route, index }))
        .filter(
          ({ route }) =>
            !normalized ||
            route.id.toLowerCase().includes(normalized) ||
            `${Math.round(route.distanceMiles)}`.includes(normalized),
        ),
    [analyses, normalized],
  );

  const matchingFleet = useMemo(
    () =>
      normalized
        ? FLEET_VEHICLES.filter(
            (vehicle) =>
              vehicle.unitId.toLowerCase().includes(normalized) ||
              vehicle.driver.toLowerCase().includes(normalized) ||
              vehicle.corridor.toLowerCase().includes(normalized),
          )
        : [],
    [normalized],
  );

  const hasResults =
    matchingViews.length > 0 ||
    matchingCorridors.length > 0 ||
    matchingRoutes.length > 0 ||
    matchingFleet.length > 0;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setOpen(true);
    inputRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-2xl flex-1">
      <form
        onSubmit={handleSubmit}
        className={`flex h-12 items-center gap-2 rounded-2xl border bg-white/95 pl-4 pr-1.5 transition-all duration-200 ${
          open
            ? "water-surface-control-active border-[#116476] bg-white ring-4 ring-[#116476]/10"
            : "water-surface-control border-slate-200/90 hover:border-slate-300"
        }`}
      >
        <Search className="size-[18px] shrink-0 text-[#116476]" />
        <input
          ref={inputRef}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          placeholder="Search corridors, routes, fleet units, or views…"
          aria-label="Search"
          className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            aria-label="Clear search"
          >
            <X className="size-4" />
          </button>
        )}
        <button
          type="submit"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-[#003d4b] px-3.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#116476] active:scale-[0.98]"
        >
          <Search className="size-3.5" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-40 max-h-[420px] overflow-y-auto rounded-2xl border border-slate-200/90 bg-white p-2 shadow-xl">
          {!hasResults ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500">
              No matching corridors, routes, or views for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {matchingRoutes.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Analysed routes
                  </p>
                  <div className="space-y-1">
                    {matchingRoutes.map(({ route, index }) => {
                      const level = riskLevelFromScore(route.averageRisk);
                      return (
                        <button
                          key={route.id}
                          type="button"
                          onClick={() => {
                            onSelectAnalysedRoute(index);
                            setOpen(false);
                          }}
                          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2.5">
                            <RouteIcon className="size-4 text-[#116476]" />
                            <span className="font-medium text-slate-800">{route.id}</span>
                            <span className="text-xs text-slate-500">
                              {Math.round(route.distanceMiles)} mi ·{" "}
                              {Math.floor(route.durationMinutes / 60)}h{" "}
                              {Math.round(route.durationMinutes % 60)}m
                            </span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_STYLES[level].badge}`}
                          >
                            {level}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {matchingCorridors.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Quick corridors
                  </p>
                  <div className="space-y-1">
                    {matchingCorridors.map((corridor) => (
                      <button
                        key={corridor.id}
                        type="button"
                        onClick={() => {
                          onSelectCorridor(corridor.origin, corridor.destination);
                          setQuery("");
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-slate-50"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <MapPin className="size-4 shrink-0 text-[#116476]" />
                          <span className="truncate font-medium text-slate-800">
                            {corridor.origin} → {corridor.destination}
                          </span>
                          <span className="hidden text-xs text-slate-400 sm:inline">
                            {corridor.distanceLabel}
                          </span>
                        </span>
                        <span className="ml-3 flex shrink-0 items-center gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${RISK_STYLES[corridor.risk].badge}`}
                          >
                            {corridor.risk}
                          </span>
                          <ArrowRight className="size-3.5 text-slate-400" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingFleet.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Fleet units
                  </p>
                  <div className="space-y-1">
                    {matchingFleet.map((unit) => (
                      <button
                        key={unit.unitId}
                        type="button"
                        onClick={() => {
                          onNavigate("Fleet");
                          setOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition hover:bg-slate-50"
                      >
                        <span className="flex items-center gap-2.5">
                          <Truck className="size-4 text-slate-500" />
                          <span className="font-medium text-slate-800">{unit.unitId}</span>
                          <span className="text-xs text-slate-500">
                            {unit.driver} · {unit.corridor}
                          </span>
                        </span>
                        <span className="text-xs font-medium text-slate-500">{unit.status}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {matchingViews.length > 0 && (
                <div>
                  <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Navigation
                  </p>
                  <div className="grid gap-1 sm:grid-cols-2">
                    {matchingViews.map((item) => (
                      <button
                        key={item.view}
                        type="button"
                        onClick={() => {
                          onNavigate(item.view);
                          setOpen(false);
                        }}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-slate-50"
                      >
                        {item.view === "Overview" ? (
                          <LayoutDashboard className="size-4 shrink-0 text-[#003d4b]" />
                        ) : (
                          <Compass className="size-4 shrink-0 text-[#003d4b]" />
                        )}
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-slate-800">
                            {item.view}
                          </span>
                          <span className="block truncate text-xs text-slate-500">
                            {item.description}
                          </span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
