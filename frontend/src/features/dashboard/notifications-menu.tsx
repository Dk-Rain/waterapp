import { Bell } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function NotificationsMenu({
  onLaunchCorridor,
}: {
  onLaunchCorridor: (origin: string, destination: string) => void;
}) {
  return (
    <div className="ml-auto flex items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="water-surface-control relative flex size-12 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/95 text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
            aria-label="View notifications"
          >
            <Bell className="size-[18px]" />
            <span
              className="absolute right-3 top-3 size-2 rounded-full bg-orange-500 ring-2 ring-white"
              aria-hidden="true"
            />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72">
          <DropdownMenuLabel>Weather alerts</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onSelect={() => onLaunchCorridor("Denver, CO", "Cheyenne, WY")}
            className="flex-col items-start gap-0.5 py-2.5"
          >
            <span className="text-xs font-semibold text-orange-700">
              I-80 Front Range · 41 mph gusts
            </span>
            <span className="text-xs text-slate-500">
              Click to analyse Denver → Cheyenne corridor
            </span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() => onLaunchCorridor("Chicago, IL", "Detroit, MI")}
            className="flex-col items-start gap-0.5 py-2.5"
          >
            <span className="text-xs font-semibold text-amber-700">
              I-94 Great Lakes · Moderate showers
            </span>
            <span className="text-xs text-slate-500">
              Click to inspect Chicago → Detroit checkpoints
            </span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
