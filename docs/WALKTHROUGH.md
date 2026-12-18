# Water App Walkthrough

This walkthrough explains how to navigate and use every part of **Water (Spotter – RouteGuard)**, and how the React frontend connects to the Django REST backend.

---

## 1. Layout & Top Controls

When you open Water (`/`), the interface uses a two-part layout defined in `frontend/src/routes/index.tsx`:

- **Left Sidebar (`AppSidebar`)**:
  - Contains the Water logo, a collapse/expand toggle on desktop (and slide-over drawer on mobile), navigation links (`Overview`, `Route planner`, `Active journeys`, `Fleet`, `Risk reports`, `Settings`), and the **Northstar Logistics** account menu.
- **Top Canvas Controls** (floating directly on the `#f5f7fa` canvas background):
  - **Search Bar (`CommandSearchBar`)**: Search cities, corridors (`Seattle`, `Chicago`), fleet units (`NL-408`), views (`Fleet`), or analysed routes (`Route A`), then click **Search** or select a result.
    - Selecting a **Quick corridor** jumps to **Route planner** and prefills Origin and Destination.
    - Selecting an **Analysed route** switches to **Route planner** and selects that route.
  - **Weather Alerts Bell (`NotificationsMenu`)**: Opens active corridor alerts. Selecting an alert launches that corridor in **Route planner** and calls Django to analyse it.

---

## 2. Operations Overview (`Overview`)

`OverviewView` (`frontend/src/features/dashboard/overview-view.tsx`) is the landing screen:

1. **Operations Header**: Shows the **Operations dashboard** greeting (`Good morning, Lawrence`), a live pulsing status badge (`Weather data updated 4 min ago`), and an **Open route planner** button.
2. **KPI Summary Cards**:
   - **Monitored corridors** — active interstate freight lanes
   - **Units en route** — active vs. total Northstar Logistics units
   - **Live checkpoints** — synced checkpoints from the latest Django analysis
   - **Weather advisories** — corridors flagged High or Severe
3. **Corridor Weather Watch**: Priority lanes with wind gusts, precipitation, risk badges, and an **Analyse** button that opens the lane in **Route planner** and triggers backend analysis.
4. **Right Column**:
   - **Active dispatch advisories**: Corridors under crosswind or shower watch.
   - **Latest planner session**: Summary of your most recent analysed route (or a **Launch route planner** shortcut).

---

## 3. Route Planner (`Route planner`)

`RoutePlannerView` (`frontend/src/features/routes/route-planner-view.tsx`) connects four modular cards to Django's `/api/trips/analyse/` endpoint:

### Step 1: Enter Journey Details (`JourneyDetailsCard`)

- Fill in **Origin**, **Destination**, **Departure**, and **Cargo weight** (or click a **Quick fill** corridor pill, or **Swap origin & destination**).
- Choose **Checkpoint spacing** (`10 mi`, `25 mi`, or `50 mi`).
- Click **Analyse routes** (or press `Enter`).
- Django geocodes the locations, fetches up to 3 alternative truck routes via HERE Routing API v8, generates checkpoints at your chosen mile interval, fetches `0–48h` hourly forecasts from Open-Meteo, evaluates weather + cargo load rules, ranks the routes, and persists the trip.

### Step 2: Compare Route Alternatives (`RouteComparisonCard`)

- Displays **Route A**, **Route B**, and **Route C** ranked by the recommendation engine:
  1. Avoid **No Travel** miles and prefer fewest **Severe** miles
  2. Fewest **High** risk miles
  3. Lowest average risk
  4. Shortest travel time
- Shows **Distance**, **Drive time**, **Severe+** miles, **High risk** miles, and **Overall status** (`Low`, `Moderate`, `High`, `Severe`, or `No Travel`).
- Route A displays the **BEST OPTION** tag alongside the recommendation rationale.

### Step 3: Inspect Route Risk & Reading Indicator (`RouteRiskCard`)

- **Risk Trend Chart (`RiskTrendChart`)**: Plots weather exposure (`0–100%`) by mile marker across the selected route.
- **Animated Circular Reading Indicator (`RiskIndicatorCircle`)**:
  - Located in the **Route risk** header next to the live status pill.
  - **Hover** over the 5-color circle to preview all five tiers (`Low`, `Moderate`, `High`, `Severe`, `No Travel`) along with Wind, Rain, Snow, and Load rule thresholds.
  - **Move away** and it closes automatically.
  - **Click** the circle to pin it open; click again (or press `Escape` / click outside) to close.
- **Load Advisory**: Updates automatically from the selected route's peak wind gusts, rain, snow, triggered load rules, and cargo weight.

### Step 4: Explore the Weather Corridor (`WeatherCorridorCard`)

- **Interactive Map (`RouteMap`)**: Draws the route line, origin/destination markers, 5-tier colored checkpoint dots, and risk heatmap overlay via Mapbox GL JS.
- **Current Corridor Outlook**: Displays peak **Wind** (`mph`), **Rainfall** (`in/hr`), and **Snowfall** (`in/hr`).
- **Forecast Window Slider (`0–48h`)**: Dragging from `Now` (`+0h`) to `+48h` dynamically re-scores checkpoints, re-evaluates cargo load rules, updates the chart and map, and re-ranks routes for that forecast hour.

---

## 4. Other Operational Views

- **Active journeys** (`frontend/src/features/journeys/active-journeys-view.tsx`): Lists en-route corridors with assigned units and an **Inspect in planner** button.
- **Fleet** (`frontend/src/features/fleet/fleet-view.tsx`): Shows Northstar Logistics units, drivers, cargo weights, and exposure levels.
- **Risk reports** (`frontend/src/features/risk-reports/risk-reports-view.tsx`): Summarizes peak wind and precipitation metrics per corridor.
- **Settings** (`frontend/src/features/settings/settings-view.tsx`): Configures high-wind gust (`mph`) and heavy-rainfall (`in/hr`) advisory preferences.

---

## 5. Verifying Locally

Run from the repository root (and `backend/` for Django):

```sh
cd backend && .\.venv\Scripts\python.exe manage.py test
npx tsc --noEmit
npm test
npm run lint
npm run build
```
