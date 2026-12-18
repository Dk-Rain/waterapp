"""Route ranking and recommendation engine."""

from __future__ import annotations

from typing import Any


def route_sort_key(route_summary: dict[str, Any]) -> tuple[float, float, float, float, float]:
    """Rank routes preferring:
    0. Avoid No Travel miles when passable alternatives exist
    1. Fewest Severe miles
    2. Fewest High miles
    3. Lowest average risk
    4. Shortest travel time
    """
    return (
        round(float(route_summary.get("no_travel_miles", 0.0)), 4),
        round(float(route_summary.get("severe_miles", 0.0)), 4),
        round(float(route_summary.get("high_risk_miles", 0.0)), 4),
        round(float(route_summary.get("average_risk", 0.0)), 6),
        round(float(route_summary.get("duration_minutes", 0.0)), 4),
    )


def rank_routes(route_summaries: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Sort route summaries and assign 1-based rank and Route A/B/C labels."""
    ordered = sorted(route_summaries, key=route_sort_key)
    ranked: list[dict[str, Any]] = []
    for idx, item in enumerate(ordered):
        updated = dict(item)
        updated["rank"] = idx + 1
        updated["is_recommended"] = idx == 0
        updated["id"] = f"Route {chr(65 + idx)}"
        ranked.append(updated)
    return ranked


def build_recommendation_rationale(best_route: dict[str, Any]) -> str:
    """Create a concise human-readable justification for the top-ranked route."""
    no_travel = float(best_route.get("no_travel_miles", 0.0))
    severe = float(best_route.get("severe_miles", 0.0))
    high = float(best_route.get("high_risk_miles", 0.0))
    duration = round(float(best_route.get("duration_minutes", 0.0)))
    hours, mins = divmod(duration, 60)

    if no_travel > 0:
        return (
            f"{best_route['id']} still faces {no_travel:.1f} No Travel miles — "
            "hold dispatch until conditions improve."
        )
    if severe == 0 and high == 0:
        return (
            f"{best_route['id']} is recommended: 0 Severe miles, 0 High-risk miles, "
            f"and {hours}h {mins}m estimated travel time."
        )
    return (
        f"{best_route['id']} ranks highest with {severe:.1f} Severe miles, "
        f"{high:.1f} High-risk miles, and {hours}h {mins}m travel time."
    )
