"""Weather classification and cargo load-weight risk engine."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Literal

RiskLevel = Literal["Low", "Moderate", "High", "Severe", "No Travel"]

RISK_ORDER: dict[RiskLevel, int] = {
    "Low": 0,
    "Moderate": 1,
    "High": 2,
    "Severe": 3,
    "No Travel": 4,
}


@dataclass(frozen=True)
class CheckpointEvaluation:
    risk_level: RiskLevel
    risk_score: float
    wind_level: RiskLevel
    rain_level: RiskLevel
    snow_level: RiskLevel
    load_rule_triggered: str


def _scale_band(value: float, low_edge: float, high_edge: float, band_min: float, band_max: float) -> float:
    if high_edge <= low_edge:
        return band_max
    ratio = max(0.0, min(1.0, (value - low_edge) / (high_edge - low_edge)))
    return band_min + ratio * (band_max - band_min)


def classify_wind(wind_mph: float) -> tuple[RiskLevel, float]:
    """Classify wind speed/gusts (mph): <25 Low, 25-34 Moderate, 35-44 High, 45-54 Severe, >=55 No Travel."""
    w = max(0.0, float(wind_mph))
    if w >= 55.0:
        return "No Travel", min(1.0, _scale_band(w, 55.0, 75.0, 0.90, 1.00))
    if w >= 45.0:
        return "Severe", _scale_band(w, 45.0, 55.0, 0.70, 0.89)
    if w >= 35.0:
        return "High", _scale_band(w, 35.0, 45.0, 0.50, 0.69)
    if w >= 25.0:
        return "Moderate", _scale_band(w, 25.0, 35.0, 0.35, 0.49)
    return "Low", _scale_band(w, 0.0, 25.0, 0.00, 0.34)


def classify_rain(rain_in_hr: float) -> tuple[RiskLevel, float]:
    """Classify rainfall (in/hr): <0.10 Low, 0.10-0.25 Moderate, 0.25-0.50 High, 0.50-1.00 Severe, >1.00 No Travel."""
    r = max(0.0, float(rain_in_hr))
    if r > 1.00:
        return "No Travel", min(1.0, _scale_band(r, 1.00, 2.00, 0.90, 1.00))
    if r >= 0.50:
        return "Severe", _scale_band(r, 0.50, 1.00, 0.70, 0.89)
    if r >= 0.25:
        return "High", _scale_band(r, 0.25, 0.50, 0.50, 0.69)
    if r >= 0.10:
        return "Moderate", _scale_band(r, 0.10, 0.25, 0.35, 0.49)
    return "Low", _scale_band(r, 0.00, 0.10, 0.00, 0.34)


def classify_snow(snow_in_hr: float) -> tuple[RiskLevel, float]:
    """Classify snowfall (in/hr): <0.5 Low, 0.5-1.0 Moderate, 1.0-2.0 High, 2.0-3.0 Severe, >3.0 No Travel."""
    s = max(0.0, float(snow_in_hr))
    if s > 3.0:
        return "No Travel", min(1.0, _scale_band(s, 3.0, 5.0, 0.90, 1.00))
    if s >= 2.0:
        return "Severe", _scale_band(s, 2.0, 3.0, 0.70, 0.89)
    if s >= 1.0:
        return "High", _scale_band(s, 1.0, 2.0, 0.50, 0.69)
    if s >= 0.5:
        return "Moderate", _scale_band(s, 0.5, 1.0, 0.35, 0.49)
    return "Low", _scale_band(s, 0.0, 0.5, 0.00, 0.34)


def evaluate_load_rules(effective_wind_mph: float, cargo_weight_lb: int) -> tuple[RiskLevel | None, float, str]:
    """Apply truck cargo weight rules against wind exposure."""
    w = max(0.0, float(effective_wind_mph))
    weight = max(0, int(cargo_weight_lb))

    if w >= 55.0:
        return "No Travel", 0.95, ">=55 mph wind: No Travel for any load"
    if 45.0 <= w < 55.0 and weight > 30000:
        return "No Travel", 0.92, "45-54 mph wind + >30,000 lb load: No Travel"
    if 35.0 <= w < 45.0 and weight > 40000:
        return "Severe", 0.78, "35-44 mph wind + >40,000 lb load: Severe"
    return None, 0.0, ""


def evaluate_checkpoint(
    *,
    wind_speed_mph: float,
    wind_gusts_mph: float,
    rain_in_hr: float,
    snow_in_hr: float,
    cargo_weight_lb: int,
) -> CheckpointEvaluation:
    """Evaluate overall weather + cargo risk at a single checkpoint."""
    effective_wind = max(float(wind_speed_mph), float(wind_gusts_mph))
    wind_level, wind_score = classify_wind(effective_wind)
    rain_level, rain_score = classify_rain(rain_in_hr)
    snow_level, snow_score = classify_snow(snow_in_hr)
    load_level, load_score, load_rule = evaluate_load_rules(effective_wind, cargo_weight_lb)

    candidates: list[tuple[RiskLevel, float]] = [
        (wind_level, wind_score),
        (rain_level, rain_score),
        (snow_level, snow_score),
    ]
    if load_level is not None:
        candidates.append((load_level, load_score))

    worst_level, worst_score = max(
        candidates,
        key=lambda item: (RISK_ORDER[item[0]], item[1]),
    )

    return CheckpointEvaluation(
        risk_level=worst_level,
        risk_score=round(worst_score, 4),
        wind_level=wind_level,
        rain_level=rain_level,
        snow_level=snow_level,
        load_rule_triggered=load_rule,
    )


def aggregate_route_risk(checkpoint_results: list[tuple[float, CheckpointEvaluation]]) -> dict[str, float | str]:
    """Compute mileage totals per tier and overall route risk level."""
    if not checkpoint_results:
        return {
            "average_risk": 0.0,
            "risk_level": "Low",
            "low_miles": 0.0,
            "moderate_miles": 0.0,
            "high_risk_miles": 0.0,
            "severe_miles": 0.0,
            "no_travel_miles": 0.0,
        }

    buckets: dict[RiskLevel, float] = {
        "Low": 0.0,
        "Moderate": 0.0,
        "High": 0.0,
        "Severe": 0.0,
        "No Travel": 0.0,
    }
    weighted_risk = 0.0
    total_miles = 0.0

    for segment_miles, evaluation in checkpoint_results:
        miles = max(0.0, float(segment_miles))
        buckets[evaluation.risk_level] += miles
        weighted_risk += evaluation.risk_score * miles
        total_miles += miles

    if total_miles > 0:
        avg_risk = weighted_risk / total_miles
    else:
        avg_risk = sum(item.risk_score for _, item in checkpoint_results) / len(checkpoint_results)

    worst_checkpoint = max(
        (item.risk_level for _, item in checkpoint_results),
        key=lambda level: RISK_ORDER[level],
    )
    if worst_checkpoint == "No Travel":
        overall_level: RiskLevel = "No Travel"
    elif avg_risk >= 0.70 or buckets["Severe"] > 0:
        overall_level = "Severe"
    elif avg_risk >= 0.50 or buckets["High"] > 0:
        overall_level = "High"
    elif avg_risk >= 0.35 or buckets["Moderate"] > 0:
        overall_level = "Moderate"
    else:
        overall_level = "Low"

    return {
        "average_risk": round(avg_risk, 4),
        "risk_level": overall_level,
        "low_miles": round(buckets["Low"], 2),
        "moderate_miles": round(buckets["Moderate"], 2),
        "high_risk_miles": round(buckets["High"], 2),
        "severe_miles": round(buckets["Severe"], 2),
        "no_travel_miles": round(buckets["No Travel"], 2),
    }
