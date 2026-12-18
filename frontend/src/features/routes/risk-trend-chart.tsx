import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { WeatherCheckpoint } from "@/lib/route-analysis";

export function RiskTrendChart({ checkpoints }: { checkpoints?: WeatherCheckpoint[] }) {
  const points =
    checkpoints?.map((checkpoint, index) => ({
      mile:
        checkpoint.mileMarker !== undefined
          ? `${Math.round(checkpoint.mileMarker)}`
          : String(index + 1),
      risk: Math.round(checkpoint.risk * 100),
    })) ?? [];
  if (!points.length)
    return (
      <div className="grid h-44 place-items-center text-sm text-slate-500">
        Run analysis to see live weather risk.
      </div>
    );
  return (
    <div className="h-44" aria-label="Weather risk by route mile">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
          <defs>
            <linearGradient id="riskFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
          <XAxis
            dataKey="mile"
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
          />
          <YAxis
            domain={[0, 100]}
            tickLine={false}
            axisLine={false}
            tick={{ fontSize: 11, fill: "#64748b" }}
          />
          <Tooltip
            formatter={(value) => [`${value}% risk`, "Weather exposure"]}
            labelFormatter={(mile) => `Mile ${mile}`}
            contentStyle={{ borderRadius: 8, borderColor: "#e2e8f0", fontSize: 12 }}
          />
          <Area
            type="monotone"
            dataKey="risk"
            stroke="#d97706"
            strokeWidth={2.5}
            fill="url(#riskFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
