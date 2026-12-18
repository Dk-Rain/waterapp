"""HERE Routing API v8 integration (with Mapbox fallback when HERE_API_KEY is unset)."""

from __future__ import annotations

from dataclasses import dataclass
from urllib.parse import quote

import httpx
from django.conf import settings

from .polyline import decode_flexpolyline

METERS_PER_MILE = 1609.344


class RoutingConfigurationError(Exception):
    """Raised when no routing provider credentials are configured."""


class RoutingLookupError(Exception):
    """Raised when geocoding or route computation fails."""


@dataclass(frozen=True)
class RawRoute:
    distance_miles: float
    duration_minutes: float
    geometry: list[list[float]]


def _geocode_here(client: httpx.Client, place: str, api_key: str) -> tuple[float, float]:
    resp = client.get(
        "https://geocode.search.hereapi.com/v1/geocode",
        params={"q": place, "limit": 1, "apiKey": api_key},
    )
    if resp.status_code >= 400:
        raise RoutingLookupError(f"HERE geocoding failed ({resp.status_code}).")
    items = resp.json().get("items") or []
    if not items:
        raise RoutingLookupError(f"Location not found: {place}")
    pos = items[0]["position"]
    return float(pos["lng"]), float(pos["lat"])


def _routes_here(
    client: httpx.Client,
    origin_coord: tuple[float, float],
    dest_coord: tuple[float, float],
    api_key: str,
) -> list[RawRoute]:
    resp = client.get(
        "https://router.hereapi.com/v8/routes",
        params={
            "origin": f"{origin_coord[1]},{origin_coord[0]}",
            "destination": f"{dest_coord[1]},{dest_coord[0]}",
            "transportMode": "truck",
            "alternatives": 2,
            "return": "polyline,summary",
            "apiKey": api_key,
        },
    )
    if resp.status_code >= 400:
        raise RoutingLookupError(f"HERE routing failed ({resp.status_code}).")
    raw_routes = resp.json().get("routes") or []
    if not raw_routes:
        raise RoutingLookupError("No drivable truck route was found.")

    results: list[RawRoute] = []
    for route in raw_routes[:3]:
        sections = route.get("sections") or []
        coords: list[list[float]] = []
        total_meters = 0.0
        total_seconds = 0.0
        for section in sections:
            summary = section.get("summary") or {}
            total_meters += float(summary.get("length", 0.0))
            total_seconds += float(summary.get("duration", 0.0))
            polyline = section.get("polyline")
            if polyline:
                section_coords = decode_flexpolyline(polyline)
                if coords and section_coords and coords[-1] == section_coords[0]:
                    coords.extend(section_coords[1:])
                else:
                    coords.extend(section_coords)
        if coords:
            results.append(
                RawRoute(
                    distance_miles=round(total_meters / METERS_PER_MILE, 2),
                    duration_minutes=round(total_seconds / 60.0, 2),
                    geometry=coords,
                )
            )
    if not results:
        raise RoutingLookupError("No valid route geometry returned by HERE.")
    return results


def _geocode_mapbox(client: httpx.Client, place: str, token: str) -> tuple[float, float]:
    encoded = quote(place)
    resp = client.get(
        f"https://api.mapbox.com/geocoding/v5/mapbox.places/{encoded}.json",
        params={"limit": 1, "access_token": token},
    )
    if resp.status_code >= 400:
        raise RoutingLookupError(f"Mapbox geocoding failed ({resp.status_code}).")
    features = resp.json().get("features") or []
    if not features:
        raise RoutingLookupError(f"Location not found: {place}")
    lng, lat = features[0]["center"]
    return float(lng), float(lat)


def _routes_mapbox(
    client: httpx.Client,
    origin_coord: tuple[float, float],
    dest_coord: tuple[float, float],
    token: str,
) -> list[RawRoute]:
    coord_path = f"{origin_coord[0]},{origin_coord[1]};{dest_coord[0]},{dest_coord[1]}"
    resp = client.get(
        f"https://api.mapbox.com/directions/v5/mapbox/driving-traffic/{coord_path}",
        params={
            "alternatives": "true",
            "geometries": "geojson",
            "overview": "full",
            "access_token": token,
        },
    )
    if resp.status_code >= 400:
        raise RoutingLookupError(f"Mapbox routing failed ({resp.status_code}).")
    raw_routes = resp.json().get("routes") or []
    if not raw_routes:
        raise RoutingLookupError("No drivable route was found.")

    return [
        RawRoute(
            distance_miles=round(float(item["distance"]) / METERS_PER_MILE, 2),
            duration_minutes=round(float(item["duration"]) / 60.0, 2),
            geometry=[[float(pt[0]), float(pt[1])] for pt in item["geometry"]["coordinates"]],
        )
        for item in raw_routes[:3]
    ]


def fetch_alternative_routes(origin: str, destination: str) -> tuple[str, list[RawRoute]]:
    """Fetch up to 3 alternative routes from HERE Routing API v8 (or Mapbox fallback)."""
    here_key = getattr(settings, "HERE_API_KEY", "").strip()
    mapbox_token = getattr(settings, "MAPBOX_ACCESS_TOKEN", "").strip()

    if not here_key and not mapbox_token:
        raise RoutingConfigurationError(
            "HERE_API_KEY is missing. Add HERE_API_KEY to .env to enable HERE Routing."
        )

    with httpx.Client(timeout=20.0) as client:
        if here_key:
            start = _geocode_here(client, origin, here_key)
            end = _geocode_here(client, destination, here_key)
            return "here", _routes_here(client, start, end, here_key)

        start = _geocode_mapbox(client, origin, mapbox_token)
        end = _geocode_mapbox(client, destination, mapbox_token)
        return "mapbox", _routes_mapbox(client, start, end, mapbox_token)
