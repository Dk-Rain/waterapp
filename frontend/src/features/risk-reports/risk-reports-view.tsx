import { Gauge } from "lucide-react";
import { ComingSoonView } from "@/features/dashboard/coming-soon-view";

export function RiskReportsView({ onOpenRoutePlanner }: { onOpenRoutePlanner: () => void }) {
  return (
    <ComingSoonView
      title="Risk reports"
      icon={<Gauge className="size-6" />}
      onOpenRoutePlanner={onOpenRoutePlanner}
    />
  );
}
