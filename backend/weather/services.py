"""Open-Meteo 0-48 hour weather forecast service."""

from __future__ import annotations

from dataclasses import dataclass

import httpx
from django.conf import settings

CM_TO_INCHES = 0.393701
MAX_BATCH_COORDINATES = 40
FORECAST_HOURS = 49  # offsets 0..48 inclusive


class WeatherLookupError(Exception):
    """Raised when Open-Meteo fails to return valid forecast data."""


@dataclass(frozen=True)
class HourlyForecastPoint:
    hour_offset: int
    forecast_time: str
    wind_speed_mph: float
    wind_gusts_mph: float
    rain_in_hr: float
    snow_in_hr: float
    precipitation_in_hr: float


def _parse_location_payload(payload: dict) -> list[HourlyForecastPoint]:
    hourly = payload.get("hourly") or {}
    times = hourly.get("time") or []
    speeds = hourly.get("wind_speed_10m") or []
    gusts = hourly.get("wind_gusts_10m") or []
    rains = hourly.get("rain") or []
    snows_cm = hourly.get("snowfall") or []
    precips = hourly.get("precipitation") or []

    count = min(FORECAST_HOURS, len(times))
    if count == 0:
        raise WeatherLookupError("Weather forecast data is unavailable for this route.")

    points: list[HourlyForecastPoint] = []
    for hour_idx in range(count):
        rain_val = float(rains[hour_idx] or 0.0) if hour_idx < len(rains) else 0.0
        snow_cm = float(snows_cm[hour_idx] or 0.0) if hour_idx < len(snows_cm) else 0.0
        precip_val = float(precips[hour_idx] or 0.0) if hour_idx < len(precips) else rain_val
        points.append(
            HourlyForecastPoint(
                hour_offset=hour_idx,
                forecast_time=str(times[hour_idx]),
                wind_speed_mph=round(
                    float(speeds[hour_idx] or 0.0) if hour_idx < len(speeds) else 0.0, 2
                ),
                wind_gusts_mph=round(
                    float(gusts[hour_idx] or 0.0) if hour_idx < len(gusts) else 0.0, 2
                ),
                rain_in_hr=round(rain_val, 3),
                snow_in_hr=round(snow_cm * CM_TO_INCHES, 3),
                precipitation_in_hr=round(precip_val, 3),
            )
        )
    return points


def fetch_hourly_weather_batch(
    coordinates: list[tuple[float, float]],
) -> list[list[HourlyForecastPoint]]:
    """Fetch 0-48h hourly Open-Meteo forecasts for a list of (longitude, latitude) pairs."""
    if not coordinates:
        return []

    base_url = getattr(settings, "OPEN_METEO_BASE_URL", "https://api.open-meteo.com/v1/forecast")
    all_results: list[list[HourlyForecastPoint]] = []

    with httpx.Client(timeout=25.0) as client:
        for start in range(0, len(coordinates), MAX_BATCH_COORDINATES):
            chunk = coordinates[start : start + MAX_BATCH_COORDINATES]
            latitudes = ",".join(f"{lat:.5f}" for _, lat in chunk)
            longitudes = ",".join(f"{lng:.5f}" for lng, _ in chunk)
            resp = client.get(
                base_url,
                params={
                    "latitude": latitudes,
                    "longitude": longitudes,
                    "hourly": "wind_speed_10m,wind_gusts_10m,rain,snowfall,precipitation",
                    "wind_speed_unit": "mph",
                    "precipitation_unit": "inch",
                    "forecast_hours": FORECAST_HOURS,
                    "timezone": "UTC",
                },
            )
            if resp.status_code >= 400:
                raise WeatherLookupError(f"Weather forecast request failed ({resp.status_code}).")

            data = resp.json()
            if isinstance(data, list):
                if len(data) != len(chunk):
                    raise WeatherLookupError("Incomplete weather batch returned by Open-Meteo.")
                for entry in data:
                    all_results.append(_parse_location_payload(entry))
            elif isinstance(data, dict):
                all_results.append(_parse_location_payload(data))
            else:
                raise WeatherLookupError("Unexpected weather response format.")

    return all_results
