export type DashboardView =
  "Overview" | "Route planner" | "Active journeys" | "Fleet" | "Risk reports" | "Settings";

export type RiskLevel = "Low" | "Moderate" | "High" | "Severe" | "No Travel";

export const RISK_STYLES: Record<RiskLevel, { dot: string; badge: string; text: string }> = {
  Low: {
    dot: "bg-emerald-500",
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70",
    text: "text-emerald-700",
  },
  Moderate: {
    dot: "bg-amber-400",
    badge: "bg-amber-50 text-amber-700 ring-1 ring-amber-200/70",
    text: "text-amber-700",
  },
  High: {
    dot: "bg-orange-500",
    badge: "bg-orange-50 text-orange-700 ring-1 ring-orange-200/70",
    text: "text-orange-700",
  },
  Severe: {
    dot: "bg-rose-600",
    badge: "bg-rose-50 text-rose-700 ring-1 ring-rose-200/70",
    text: "text-rose-700",
  },
  "No Travel": {
    dot: "bg-rose-950",
    badge: "bg-rose-950 text-white ring-1 ring-rose-900",
    text: "text-rose-950",
  },
};

export function riskLevelFromScore(averageRisk: number): RiskLevel {
  if (averageRisk >= 0.9) return "No Travel";
  if (averageRisk >= 0.7) return "Severe";
  if (averageRisk >= 0.5) return "High";
  if (averageRisk >= 0.35) return "Moderate";
  return "Low";
}

export type CorridorPreset = {
  id: string;
  name: string;
  origin: string;
  destination: string;
  distanceLabel: string;
  windSummary: string;
  precipSummary: string;
  risk: RiskLevel;
  unitId: string;
};

export const MONITORED_CORRIDORS: CorridorPreset[] = [
  {
    id: "cor-1",
    name: "I-94 Great Lakes Freight",
    origin: "Chicago, IL",
    destination: "Detroit, MI",
    distanceLabel: "282 mi",
    windSummary: "24 mph gusts",
    precipSummary: "0.08 in/hr",
    risk: "Moderate",
    unitId: "NL-408",
  },
  {
    id: "cor-2",
    name: "I-5 Pacific Cascade",
    origin: "Seattle, WA",
    destination: "Portland, OR",
    distanceLabel: "174 mi",
    windSummary: "18 mph gusts",
    precipSummary: "0.14 in/hr",
    risk: "Low",
    unitId: "NL-219",
  },
  {
    id: "cor-3",
    name: "I-80 Front Range Pass",
    origin: "Denver, CO",
    destination: "Cheyenne, WY",
    distanceLabel: "102 mi",
    windSummary: "41 mph gusts",
    precipSummary: "0.02 in/hr",
    risk: "High",
    unitId: "NL-512",
  },
  {
    id: "cor-4",
    name: "I-45 Gulf Coast Link",
    origin: "Dallas, TX",
    destination: "Houston, TX",
    distanceLabel: "239 mi",
    windSummary: "14 mph gusts",
    precipSummary: "0.00 in/hr",
    risk: "Low",
    unitId: "NL-304",
  },
];

export type FleetVehicle = {
  unitId: string;
  driver: string;
  trailer: string;
  capacityLb: string;
  corridor: string;
  status: "En route" | "Pre-dispatch" | "Standby";
  risk: RiskLevel;
};

export const FLEET_VEHICLES: FleetVehicle[] = [
  {
    unitId: "NL-408",
    driver: "M. Alvarez",
    trailer: "53' Dry Van",
    capacityLb: "35,000 lb",
    corridor: "Chicago, IL → Detroit, MI",
    status: "En route",
    risk: "Moderate",
  },
  {
    unitId: "NL-219",
    driver: "K. Patel",
    trailer: "53' Reefer",
    capacityLb: "38,400 lb",
    corridor: "Seattle, WA → Portland, OR",
    status: "En route",
    risk: "Low",
  },
  {
    unitId: "NL-512",
    driver: "T. Brooks",
    trailer: "48' Flatbed",
    capacityLb: "41,200 lb",
    corridor: "Denver, CO → Cheyenne, WY",
    status: "Pre-dispatch",
    risk: "High",
  },
  {
    unitId: "NL-304",
    driver: "S. Nguyen",
    trailer: "53' Dry Van",
    capacityLb: "29,500 lb",
    corridor: "Dallas, TX → Houston, TX",
    status: "Standby",
    risk: "Low",
  },
];

export const NAV_ITEMS: Array<{ view: DashboardView; description: string }> = [
  { view: "Overview", description: "Operations dashboard & live weather feed" },
  { view: "Route planner", description: "Compare routes against live weather risk" },
  { view: "Active journeys", description: "Coming soon" },
  { view: "Fleet", description: "Coming soon" },
  { view: "Risk reports", description: "Coming soon" },
  { view: "Settings", description: "Sampling thresholds & alert preferences" },
];
