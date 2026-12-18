import { MapPinned } from "lucide-react";
import { ComingSoonView } from "@/features/dashboard/coming-soon-view";

export function ActiveJourneysView({ onOpenRoutePlanner }: { onOpenRoutePlanner: () => void }) {
  return (
    <ComingSoonView
      title="Active journeys"
      icon={<MapPinned className="size-6" />}
      onOpenRoutePlanner={onOpenRoutePlanner}
    />
  );
}
