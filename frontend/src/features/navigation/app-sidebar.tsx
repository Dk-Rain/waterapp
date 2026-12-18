import {
  Bell,
  CircleHelp,
  Gauge,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPinned,
  PanelLeftClose,
  PanelLeftOpen,
  Route,
  Settings,
  Truck,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { DashboardView } from "@/features/dashboard/dashboard-data";

const items: Array<{ label: DashboardView; icon: typeof LayoutDashboard }> = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Route planner", icon: Route },
  { label: "Active journeys", icon: MapPinned },
  { label: "Fleet", icon: Truck },
  { label: "Risk reports", icon: Gauge },
  { label: "Settings", icon: Settings },
];

export function AppSidebar({
  collapsed,
  mobileOpen,
  onToggle,
  activeItem,
  onNavigate,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  onToggle: () => void;
  activeItem: DashboardView;
  onNavigate: (item: DashboardView) => void;
}) {
  return (
    <aside
      className={`${mobileOpen ? "fixed inset-y-0 left-0 z-40 flex" : "hidden"} top-0 h-screen shrink-0 flex-col bg-[#003d4b] p-3 text-white shadow-xl transition-all duration-200 lg:sticky lg:z-auto lg:flex ${collapsed ? "w-[72px]" : "w-52"}`}
    >
      <div className={`mb-8 flex items-center ${collapsed ? "justify-center" : "justify-between"}`}>
        <div className="flex items-center gap-2 overflow-hidden">
          <img
            src="/water-logo.png"
            alt="Water"
            className="size-9 shrink-0 rounded-lg object-cover"
          />
          {!collapsed && <span className="text-xl font-bold tracking-tight">water</span>}
        </div>
        <button
          onClick={onToggle}
          className={`rounded-md p-2 text-slate-200 hover:bg-white/10 ${collapsed ? "hidden" : ""}`}
          aria-label="Collapse menu"
        >
          <PanelLeftClose className="size-4" />
        </button>
      </div>
      {collapsed && (
        <button
          onClick={onToggle}
          className="mb-6 flex w-full justify-center rounded-md p-2 text-slate-200 hover:bg-white/10"
          aria-label="Expand menu"
        >
          <PanelLeftOpen className="size-5" />
        </button>
      )}
      <nav className="space-y-2">
        {items.map(({ label, icon: Icon }) => (
          <button
            key={label}
            onClick={() => onNavigate(label)}
            title={collapsed ? label : undefined}
            className={`flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm font-medium transition ${label === activeItem ? "border-l-4 border-cyan-200 bg-[#116476] text-white" : "text-slate-100 hover:bg-white/10 hover:text-white"}`}
          >
            <Icon className="size-5 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </button>
        ))}
      </nav>
      <div className="mt-auto border-t border-white/10 pt-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={`flex w-full items-center gap-3 rounded-lg p-2 text-left transition hover:bg-white/10 ${collapsed ? "justify-center" : ""}`}
              aria-label="Open account menu"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-cyan-100 text-xs font-bold text-[#003d4b]">
                NL
              </span>
              {!collapsed && (
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">Northstar Logistics</span>
                  <span className="block truncate text-xs text-slate-300">Operations team</span>
                </span>
              )}
              {!collapsed && <ChevronDown className="size-4 text-slate-300" />}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align={collapsed ? "center" : "start"} className="mb-2">
            <DropdownMenuLabel>
              <span className="block">Northstar Logistics</span>
              <span className="font-normal text-slate-500">Operations team</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => onNavigate("Overview")}>
              <CircleHelp className="mr-2 size-4" />
              Help
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => onNavigate("Settings")}>
              <Bell className="mr-2 size-4" />
              Notification
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-rose-700 focus:bg-rose-50 focus:text-rose-700">
              <LogOut className="mr-2 size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
