import { JourneyDetailsCard } from "@/features/routes/journey-details-card";
import { RouteComparisonCard } from "@/features/routes/route-comparison-card";
import { RouteRiskCard } from "@/features/routes/route-risk-card";
import { WeatherCorridorCard } from "@/features/routes/weather-corridor-card";
import type { AnalysedRoute, CheckpointInterval } from "@/lib/route-analysis";

type RoutePlannerViewProps = {
  origin: string;
  destination: string;
  departure: string;
  cargoWeight: string;
  checkpointInterval: CheckpointInterval;
  hour: number;
  route: number;
  analyses: AnalysedRoute[];
  recommendationReason: string;
  analysisError: string | null;
  isAnalysing: boolean;
  onOriginChange: (value: string) => void;
  onDestinationChange: (value: string) => void;
  onDepartureChange: (value: string) => void;
  onCargoWeightChange: (value: string) => void;
  onCheckpointIntervalChange: (interval: CheckpointInterval) => void;
  onSwapLocations: () => void;
  onHourChange: (hour: number) => void;
  onSelectRoute: (index: number) => void;
  onSelectPreset: (origin: string, destination: string) => void;
  onOpenAdvisoryReport: () => void;
  onRunAnalysis: () => void;
};

export function RoutePlannerView({
  origin,
  destination,
  departure,
  cargoWeight,
  checkpointInterval,
  hour,
  route,
  analyses,
  recommendationReason,
  analysisError,
  isAnalysing,
  onOriginChange,
  onDestinationChange,
  onDepartureChange,
  onCargoWeightChange,
  onCheckpointIntervalChange,
  onSwapLocations,
  onHourChange,
  onSelectRoute,
  onSelectPreset,
  onOpenAdvisoryReport,
  onRunAnalysis,
}: RoutePlannerViewProps) {
  const selectedRoute = analyses[route];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-300">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Route planner</h1>
        {selectedRoute && (
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 px-3.5 py-1.5 text-xs font-medium text-slate-600 shadow-2xs">
            <span className="relative flex size-2.5" aria-hidden="true">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex size-2.5 rounded-full bg-[#116476]" />
            </span>
            {analyses.length} live routes · {selectedRoute.checkpoints.length} checkpoints (
            {checkpointInterval} mi)
          </span>
        )}
      </div>

      <JourneyDetailsCard
        origin={origin}
        destination={destination}
        departure={departure}
        cargoWeight={cargoWeight}
        checkpointInterval={checkpointInterval}
        isAnalysing={isAnalysing}
        analysisError={analysisError}
        onOriginChange={onOriginChange}
        onDestinationChange={onDestinationChange}
        onDepartureChange={onDepartureChange}
        onCargoWeightChange={onCargoWeightChange}
        onCheckpointIntervalChange={onCheckpointIntervalChange}
        onSwapLocations={onSwapLocations}
        onSelectPreset={onSelectPreset}
        onRunAnalysis={onRunAnalysis}
      />

      <div className="grid gap-6 2xl:grid-cols-[1fr_340px]">
        <RouteComparisonCard
          analyses={analyses}
          selectedIndex={route}
          recommendationReason={recommendationReason}
          onSelectRoute={onSelectRoute}
        />
        <RouteRiskCard
          selectedRoute={selectedRoute}
          cargoWeight={cargoWeight}
          onOpenAdvisoryReport={onOpenAdvisoryReport}
        />
      </div>

      <WeatherCorridorCard selectedRoute={selectedRoute} hour={hour} onHourChange={onHourChange} />
    </div>
  );
}
