import { createFileRoute } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useMemo, useState } from "react";
import { AnalysisLoaderOverlay } from "@/features/dashboard/analysis-loader-overlay";
import { CommandSearchBar } from "@/features/dashboard/command-search-bar";
import { type DashboardView } from "@/features/dashboard/dashboard-data";
import { NotificationsMenu } from "@/features/dashboard/notifications-menu";
import { OverviewView } from "@/features/dashboard/overview-view";
import { FleetView } from "@/features/fleet/fleet-view";
import { ActiveJourneysView } from "@/features/journeys/active-journeys-view";
import { AppSidebar } from "@/features/navigation/app-sidebar";
import { RiskReportsView } from "@/features/risk-reports/risk-reports-view";
import { LoadAdvisoryModal, type AdvisoryModalMode } from "@/features/routes/load-advisory-modal";
import { RoutePlannerView } from "@/features/routes/route-planner-view";
import { SettingsView } from "@/features/settings/settings-view";
import {
  analyseJourney,
  projectRoutesAtHour,
  type AnalysedRoute,
  type CheckpointInterval,
} from "@/lib/route-analysis";

export const Route = createFileRoute("/")({ component: Dashboard });

function Dashboard() {
  const [route, setRoute] = useState(0);
  const [hour, setHour] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeView, setActiveView] = useState<DashboardView>("Overview");
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [departure, setDeparture] = useState(() => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  });
  const [cargoWeight, setCargoWeight] = useState("35,000 lb");
  const [checkpointInterval, setCheckpointInterval] = useState<CheckpointInterval>(25);
  const [baseAnalyses, setBaseAnalyses] = useState<AnalysedRoute[]>([]);
  const [recommendationReason, setRecommendationReason] = useState("");
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isAnalysing, setIsAnalysing] = useState(false);
  const [advisoryMode, setAdvisoryMode] = useState<AdvisoryModalMode>("closed");

  const analyses = useMemo(() => {
    if (!baseAnalyses.length) return baseAnalyses;
    return projectRoutesAtHour(baseAnalyses, hour);
  }, [baseAnalyses, hour]);

  const runAnalysis = async (nextOrigin = origin, nextDestination = destination) => {
    const cleanOrigin = nextOrigin.trim();
    const cleanDestination = nextDestination.trim();
    if (!cleanOrigin || !cleanDestination) {
      setAnalysisError("Enter both an origin and destination to analyse routes.");
      return;
    }
    setIsAnalysing(true);
    setAnalysisError(null);
    try {
      const result = await analyseJourney({
        origin: cleanOrigin,
        destination: cleanDestination,
        departure,
        cargoWeight,
        checkpointIntervalMiles: checkpointInterval,
        forecastHour: hour,
      });
      setBaseAnalyses(result.routes);
      setRecommendationReason(result.recommendationReason);
      setRoute(0);
      setAdvisoryMode("open");
    } catch (error) {
      setAnalysisError(error instanceof Error ? error.message : "Unable to analyse this journey.");
    } finally {
      setIsAnalysing(false);
    }
  };

  const launchCorridor = (nextOrigin: string, nextDestination: string) => {
    setOrigin(nextOrigin);
    setDestination(nextDestination);
    setActiveView("Route planner");
    void runAnalysis(nextOrigin, nextDestination);
  };

  const prefillCorridor = (nextOrigin: string, nextDestination: string) => {
    setOrigin(nextOrigin);
    setDestination(nextDestination);
    setAnalysisError(null);
    setActiveView("Route planner");
  };

  return (
    <div className="flex min-h-screen bg-[#f5f7fa] text-slate-900">
      {mobileOpen && (
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/35 lg:hidden"
          aria-label="Close menu"
        />
      )}
      <AppSidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        activeItem={activeView}
        onNavigate={(item) => {
          setActiveView(item);
          setMobileOpen(false);
        }}
        onToggle={() => {
          setCollapsed((value) => !value);
          setMobileOpen(false);
        }}
      />
      <main className="min-w-0 flex-1 px-5 py-5 lg:px-8 lg:py-7">
        <div className="mb-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="water-surface-control flex size-12 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/95 text-slate-600 transition hover:border-slate-300 hover:bg-white lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>

          <CommandSearchBar
            analyses={analyses}
            onNavigate={setActiveView}
            onSelectCorridor={prefillCorridor}
            onSelectAnalysedRoute={(index) => {
              setRoute(index);
              setActiveView("Route planner");
            }}
          />

          <NotificationsMenu onLaunchCorridor={launchCorridor} />
        </div>

        {activeView === "Overview" && (
          <OverviewView
            analyses={analyses}
            origin={origin}
            destination={destination}
            onOpenRoutePlanner={() => setActiveView("Route planner")}
            onLaunchCorridor={launchCorridor}
          />
        )}

        {activeView === "Route planner" && (
          <RoutePlannerView
            origin={origin}
            destination={destination}
            departure={departure}
            cargoWeight={cargoWeight}
            checkpointInterval={checkpointInterval}
            hour={hour}
            route={route}
            analyses={analyses}
            recommendationReason={recommendationReason}
            analysisError={analysisError}
            isAnalysing={isAnalysing}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
            onDepartureChange={setDeparture}
            onCargoWeightChange={setCargoWeight}
            onCheckpointIntervalChange={setCheckpointInterval}
            onSwapLocations={() => {
              setOrigin(destination);
              setDestination(origin);
            }}
            onHourChange={setHour}
            onSelectRoute={setRoute}
            onSelectPreset={prefillCorridor}
            onOpenAdvisoryReport={() => setAdvisoryMode("open")}
            onRunAnalysis={() => void runAnalysis()}
          />
        )}

        {activeView === "Active journeys" && (
          <ActiveJourneysView onOpenRoutePlanner={() => setActiveView("Route planner")} />
        )}

        {activeView === "Fleet" && (
          <FleetView onOpenRoutePlanner={() => setActiveView("Route planner")} />
        )}

        {activeView === "Risk reports" && (
          <RiskReportsView onOpenRoutePlanner={() => setActiveView("Route planner")} />
        )}

        {activeView === "Settings" && <SettingsView />}
      </main>

      <AnalysisLoaderOverlay visible={isAnalysing} />
      <LoadAdvisoryModal
        mode={advisoryMode}
        selectedRoute={analyses[route]}
        origin={origin}
        destination={destination}
        departure={departure}
        cargoWeight={cargoWeight}
        checkpointInterval={checkpointInterval}
        hour={hour}
        recommendationReason={recommendationReason}
        onMinimize={() => setAdvisoryMode("minimized")}
        onExpand={() => setAdvisoryMode("open")}
        onClose={() => setAdvisoryMode("closed")}
      />
    </div>
  );
}
