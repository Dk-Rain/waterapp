import type { RiskLevel } from "@/features/dashboard/dashboard-data";

export type Coordinate = [number, number];
export type CheckpointInterval = 10 | 25 | 50;

export type HourlyCheckpointWeather = {
  hourOffset: number;
  forecastTime: string;
  windSpeed: number;
  windGusts: number;
  rain: number;
  snow: number;
  precipitation: number;
  risk: number;
  riskLevel: RiskLevel;
  windLevel: RiskLevel;
  rainLevel: RiskLevel;
  snowLevel: RiskLevel;
  loadRuleTriggered: string;
};

export type WeatherCheckpoint = {
  sequence: number;
  mileMarker: number;
  segmentMiles: number;
  coordinate: Coordinate;
  estimatedArrival: string;
  forecastTime: string;
  windSpeed: number;
  windGusts: number;
  rain: number;
  snow: number;
  precipitation: number;
  risk: number;
  riskLevel: RiskLevel;
  windLevel: RiskLevel;
  rainLevel: RiskLevel;
  snowLevel: RiskLevel;
  loadRuleTriggered: string;
  hourly: HourlyCheckpointWeather[];
};

export type AnalysedRoute = {
  id: string;
  rank: number;
  isRecommended: boolean;
  distanceMiles: number;
  durationMinutes: number;
  geometry: Coordinate[];
  checkpoints: WeatherCheckpoint[];
  averageRisk: number;
  riskLevel: RiskLevel;
  lowMiles: number;
  moderateMiles: number;
  highRiskMiles: number;
  severeMiles: number;
  noTravelMiles: number;
};

export type TripAnalysisResult = {
  tripId: number;
  origin: string;
  destination: string;
  departure: string;
  cargoWeightLb: number;
  checkpointIntervalMiles: CheckpointInterval;
  forecastHour: number;
  routingProvider: string;
  recommendationReason: string;
  routes: AnalysedRoute[];
};

const API_BASE_URL = (import.meta.env["VITE_API_BASE_URL"] as string | undefined)?.trim() ?? "";

export function parseCargoWeightLb(rawWeight: string): number {
  const digits = rawWeight.replace(/[^0-9]/g, "");
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 35000;
}

export async function analyseJourney(params: {
  origin: string;
  destination: string;
  departure?: string;
  cargoWeight?: string;
  checkpointIntervalMiles?: CheckpointInterval;
  forecastHour?: number;
}): Promise<TripAnalysisResult> {
  const response = await fetch(`${API_BASE_URL}/api/trips/analyse/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      origin: params.origin,
      destination: params.destination,
      departure: params.departure ?? "",
      cargoWeightLb: parseCargoWeightLb(params.cargoWeight ?? "35,000 lb"),
      checkpointIntervalMiles: params.checkpointIntervalMiles ?? 25,
      forecastHour: params.forecastHour ?? 0,
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as TripAnalysisResult & {
    detail?: string;
  };
  if (!response.ok) {
    throw new Error(payload.detail ?? `Route analysis failed (${response.status}).`);
  }
  return payload;
}

const RISK_RANK: Record<RiskLevel, number> = {
  Low: 0,
  Moderate: 1,
  High: 2,
  Severe: 3,
  "No Travel": 4,
};

export function projectRoutesAtHour(routes: AnalysedRoute[], hourOffset: number): AnalysedRoute[] {
  const projected = routes.map((route) => {
    const updatedCheckpoints = route.checkpoints.map((cp) => {
      const hourData =
        cp.hourly[Math.min(Math.max(0, hourOffset), Math.max(0, cp.hourly.length - 1))];
      if (!hourData) return cp;
      return {
        ...cp,
        windSpeed: hourData.windSpeed,
        windGusts: hourData.windGusts,
        rain: hourData.rain,
        snow: hourData.snow,
        precipitation: hourData.precipitation,
        risk: hourData.risk,
        riskLevel: hourData.riskLevel,
        windLevel: hourData.windLevel,
        rainLevel: hourData.rainLevel,
        snowLevel: hourData.snowLevel,
        loadRuleTriggered: hourData.loadRuleTriggered,
      };
    });

    const buckets: Record<RiskLevel, number> = {
      Low: 0,
      Moderate: 0,
      High: 0,
      Severe: 0,
      "No Travel": 0,
    };
    let weightedRisk = 0;
    let totalMiles = 0;
    let worstLevel: RiskLevel = "Low";

    for (const cp of updatedCheckpoints) {
      const miles = Math.max(0, cp.segmentMiles);
      buckets[cp.riskLevel] += miles;
      weightedRisk += cp.risk * miles;
      totalMiles += miles;
      if (RISK_RANK[cp.riskLevel] > RISK_RANK[worstLevel]) {
        worstLevel = cp.riskLevel;
      }
    }

    const averageRisk =
      totalMiles > 0
        ? weightedRisk / totalMiles
        : updatedCheckpoints.reduce((acc, cp) => acc + cp.risk, 0) /
          Math.max(1, updatedCheckpoints.length);

    let overall: RiskLevel = "Low";
    if (worstLevel === "No Travel") overall = "No Travel";
    else if (averageRisk >= 0.7 || buckets.Severe > 0) overall = "Severe";
    else if (averageRisk >= 0.5 || buckets.High > 0) overall = "High";
    else if (averageRisk >= 0.35 || buckets.Moderate > 0) overall = "Moderate";

    return {
      ...route,
      checkpoints: updatedCheckpoints,
      averageRisk: Number(averageRisk.toFixed(4)),
      riskLevel: overall,
      lowMiles: Number(buckets.Low.toFixed(2)),
      moderateMiles: Number(buckets.Moderate.toFixed(2)),
      highRiskMiles: Number(buckets.High.toFixed(2)),
      severeMiles: Number(buckets.Severe.toFixed(2)),
      noTravelMiles: Number(buckets["No Travel"].toFixed(2)),
    };
  });

  const sorted = [...projected].sort((a, b) => {
    if (a.noTravelMiles !== b.noTravelMiles) return a.noTravelMiles - b.noTravelMiles;
    if (a.severeMiles !== b.severeMiles) return a.severeMiles - b.severeMiles;
    if (a.highRiskMiles !== b.highRiskMiles) return a.highRiskMiles - b.highRiskMiles;
    if (a.averageRisk !== b.averageRisk) return a.averageRisk - b.averageRisk;
    return a.durationMinutes - b.durationMinutes;
  });

  return sorted.map((route, idx) => ({
    ...route,
    rank: idx + 1,
    isRecommended: idx === 0,
    id: `Route ${String.fromCharCode(65 + idx)}`,
  }));
}
