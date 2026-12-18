import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Route } from "@/routes/index";

describe("Dashboard UI & navigation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it("renders without a header bar and keeps Operations dashboard in Overview only", () => {
    const Dashboard = Route.options.component!;
    const { container } = render(<Dashboard />);

    expect(container.querySelector("header")).toBeNull();
    expect(screen.queryByText("⌘ K")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getAllByAltText("Water")).toHaveLength(1);
    expect(screen.getByPlaceholderText(/search corridors/i)).toBeInTheDocument();

    expect(screen.getByText("Operations dashboard")).toBeInTheDocument();
    expect(screen.getByText("Good morning, Lawrence")).toBeInTheDocument();
    expect(screen.getByText("Weather data updated 4 min ago")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Route planner" }));

    expect(screen.queryByText("Operations dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Good morning, Lawrence")).not.toBeInTheDocument();
    expect(screen.queryByText("Weather data updated 4 min ago")).not.toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Route planner" })).toBeInTheDocument();
    expect(screen.queryByText("Dispatch planning")).not.toBeInTheDocument();
    expect(screen.queryByText("Mapbox & Open-Meteo ready")).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Compare live Mapbox route alternatives against real-time wind and rainfall checkpoints.",
      ),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Journey details")).toBeInTheDocument();
    expect(screen.queryByText("Risk trend histogram")).not.toBeInTheDocument();
    expect(screen.queryByText("Normal operations")).not.toBeInTheDocument();

    const indicatorButton = screen.getByRole("button", { name: "Risk reading indicators" });
    fireEvent.mouseEnter(indicatorButton);
    expect(screen.getByText("Normal operations")).toBeInTheDocument();
    expect(screen.getByText("Monitor conditions")).toBeInTheDocument();
    expect(screen.getByText("Dispatch review needed")).toBeInTheDocument();
    expect(screen.getByText("Consider alternate route")).toBeInTheDocument();
    expect(screen.getByText("No Travel")).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "10 mi" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "25 mi" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "50 mi" })).toBeInTheDocument();

    fireEvent.mouseLeave(indicatorButton);
    expect(screen.queryByText("Normal operations")).not.toBeInTheDocument();

    fireEvent.click(indicatorButton);
    fireEvent.mouseLeave(indicatorButton);
    expect(screen.getByText("Normal operations")).toBeInTheDocument();

    fireEvent.click(indicatorButton);
    expect(screen.queryByText("Normal operations")).not.toBeInTheDocument();

    const departureInput = screen.getByLabelText("Departure") as HTMLInputElement;
    const weightInput = screen.getByLabelText("Cargo weight") as HTMLInputElement;
    fireEvent.change(departureInput, { target: { value: "Dec 21, 2026 · 09:30" } });
    fireEvent.change(weightInput, { target: { value: "40,000 lb" } });
    expect(departureInput.value).toBe("Dec 21, 2026 · 09:30");
    expect(weightInput.value).toBe("40,000 lb");
  });

  it("allows searching and selecting a corridor to jump into Route planner", () => {
    const Dashboard = Route.options.component!;
    render(<Dashboard />);

    const searchInput = screen.getByLabelText("Search");
    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "Seattle" } });

    const corridorButton = screen.getByRole("button", {
      name: /^Seattle, WA\s*→\s*Portland, OR/i,
    });
    fireEvent.click(corridorButton);

    expect(screen.getByRole("heading", { name: "Route planner" })).toBeInTheDocument();
    expect((screen.getByLabelText("Origin") as HTMLInputElement).value).toBe("Seattle, WA");
    expect((screen.getByLabelText("Destination") as HTMLInputElement).value).toBe("Portland, OR");
  });

  it("shows Coming soon when clicking Active journeys, Fleet, or Risk reports", () => {
    const Dashboard = Route.options.component!;
    render(<Dashboard />);

    for (const label of ["Active journeys", "Fleet", "Risk reports"]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(screen.getByRole("heading", { name: label })).toBeInTheDocument();
      expect(screen.getByText(`${label} is coming soon`)).toBeInTheDocument();
    }
  });

  it("shows app-wide spiro loader on Submit, opens Full Load Advisory Report popup, and supports minimizing", async () => {
    let resolveFetch!: (value: Response) => void;
    const fetchPromise = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(fetchPromise));

    const Dashboard = Route.options.component!;
    render(<Dashboard />);

    fireEvent.click(screen.getByRole("button", { name: "Route planner" }));
    fireEvent.change(screen.getByLabelText("Origin"), { target: { value: "Chicago, IL" } });
    fireEvent.change(screen.getByLabelText("Destination"), { target: { value: "Detroit, MI" } });

    const submitButton = screen.getByRole("button", { name: "Submit" });
    fireEvent.click(submitButton);

    expect(screen.getByRole("status", { name: /analysing live routes/i })).toBeInTheDocument();
    expect(submitButton).toHaveTextContent("Submit");

    resolveFetch({
      ok: true,
      json: async () => ({
        tripId: 1,
        origin: "Chicago, IL",
        destination: "Detroit, MI",
        departure: "Dec 20, 2026 · 08:00",
        cargoWeightLb: 35000,
        checkpointIntervalMiles: 25,
        forecastHour: 0,
        routingProvider: "here",
        recommendationReason:
          "Route A is recommended: 0 Severe miles, 0 High-risk miles, and 4h 30m estimated travel time.",
        routes: [
          {
            id: "Route A",
            rank: 1,
            isRecommended: true,
            distanceMiles: 282,
            durationMinutes: 270,
            geometry: [
              [-87.6298, 41.8781],
              [-83.0458, 42.3314],
            ],
            averageRisk: 0.21,
            riskLevel: "Low",
            lowMiles: 282,
            moderateMiles: 0,
            highRiskMiles: 0,
            severeMiles: 0,
            noTravelMiles: 0,
            checkpoints: [
              {
                sequence: 1,
                mileMarker: 0,
                segmentMiles: 141,
                coordinate: [-87.6298, 41.8781],
                windSpeed: 12,
                windGusts: 17,
                rain: 0,
                snow: 0,
                precipitation: 0,
                risk: 0.21,
                riskLevel: "Low",
                windLevel: "Low",
                rainLevel: "Low",
                snowLevel: "Low",
                loadRuleTriggered: "",
                hourly: [
                  {
                    hourOffset: 0,
                    forecastTime: "2026-12-20T08:00",
                    windSpeed: 12,
                    windGusts: 17,
                    rain: 0,
                    snow: 0,
                    precipitation: 0,
                    risk: 0.21,
                    riskLevel: "Low",
                    windLevel: "Low",
                    rainLevel: "Low",
                    snowLevel: "Low",
                    loadRuleTriggered: "",
                  },
                ],
              },
            ],
          },
        ],
      }),
    } as Response);

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });
    expect(screen.getByText("Full Load Advisory Report")).toBeInTheDocument();
    expect(screen.getByText(/17 mph peak gusts/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Minimize load advisory report" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByText(/Load Advisory · Route A \(Low\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });
});
