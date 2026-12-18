import { Truck } from "lucide-react";
import { ComingSoonView } from "@/features/dashboard/coming-soon-view";

export function FleetView({ onOpenRoutePlanner }: { onOpenRoutePlanner: () => void }) {
  return (
    <ComingSoonView
      title="Fleet"
      icon={<Truck className="size-6" />}
      onOpenRoutePlanner={onOpenRoutePlanner}
    />
  );
}
