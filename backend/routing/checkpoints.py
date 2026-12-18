"""Distance-based checkpoint generator along route geometries."""

from __future__ import annotations

import math
from dataclasses import dataclass

EARTH_RADIUS_MILES = 3958.7613
ALLOWED_INTERVALS = (10, 25, 50)


@dataclass(frozen=True)
class GeneratedCheckpoint:
    sequence: int
    mile_marker: float
    longitude: float
    latitude: float
    segment_miles: float


def haversine_miles(coord_a: list[float], coord_b: list[float]) -> float:
    """Great-circle distance in miles between two [lng, lat] coordinates."""
    lon1, lat1 = math.radians(coord_a[0]), math.radians(coord_a[1])
    lon2, lat2 = math.radians(coord_b[0]), math.radians(coord_b[1])
    d_lon = lon2 - lon1
    d_lat = lat2 - lat1
    a = math.sin(d_lat / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin(d_lon / 2) ** 2
    return 2 * EARTH_RADIUS_MILES * math.asin(min(1.0, math.sqrt(a)))


def generate_checkpoints(
    coordinates: list[list[float]],
    interval_miles: int = 25,
    total_distance_miles: float | None = None,
) -> list[GeneratedCheckpoint]:
    """Sample checkpoints every 10, 25, or 50 miles along a [lng, lat] polyline."""
    if not coordinates:
        return []
    if len(coordinates) == 1:
        return [
            GeneratedCheckpoint(
                sequence=1,
                mile_marker=0.0,
                longitude=coordinates[0][0],
                latitude=coordinates[0][1],
                segment_miles=total_distance_miles or 0.0,
            )
        ]

    step = interval_miles if interval_miles in ALLOWED_INTERVALS else 25

    cumulative: list[float] = [0.0]
    for idx in range(1, len(coordinates)):
        cumulative.append(cumulative[-1] + haversine_miles(coordinates[idx - 1], coordinates[idx]))

    geom_total = cumulative[-1]
    effective_total = total_distance_miles if total_distance_miles and total_distance_miles > 0 else geom_total

    if geom_total <= 0:
        return [
            GeneratedCheckpoint(
                sequence=1,
                mile_marker=0.0,
                longitude=coordinates[0][0],
                latitude=coordinates[0][1],
                segment_miles=effective_total,
            )
        ]

    sampled_points: list[tuple[float, float, float]] = [(0.0, coordinates[0][0], coordinates[0][1])]
    next_mile = float(step)
    seg_idx = 0

    while next_mile < geom_total - 0.5:
        while seg_idx < len(cumulative) - 2 and cumulative[seg_idx + 1] < next_mile:
            seg_idx += 1
        seg_start = cumulative[seg_idx]
        seg_end = cumulative[seg_idx + 1]
        ratio = 0.0 if seg_end <= seg_start else (next_mile - seg_start) / (seg_end - seg_start)
        p1 = coordinates[seg_idx]
        p2 = coordinates[seg_idx + 1]
        lng = round(p1[0] + ratio * (p2[0] - p1[0]), 6)
        lat = round(p1[1] + ratio * (p2[1] - p1[1]), 6)
        sampled_points.append((next_mile, lng, lat))
        next_mile += step

    end_pt = coordinates[-1]
    if geom_total - sampled_points[-1][0] >= 0.25 or len(sampled_points) == 1:
        sampled_points.append((geom_total, end_pt[0], end_pt[1]))

    scale = effective_total / geom_total if geom_total > 0 else 1.0
    scaled_miles = [mile * scale for mile, _, _ in sampled_points]

    result: list[GeneratedCheckpoint] = []
    for idx, (_, lng, lat) in enumerate(sampled_points):
        prev_mid = 0.0 if idx == 0 else (scaled_miles[idx - 1] + scaled_miles[idx]) / 2.0
        next_mid = (
            effective_total
            if idx == len(sampled_points) - 1
            else (scaled_miles[idx] + scaled_miles[idx + 1]) / 2.0
        )
        result.append(
            GeneratedCheckpoint(
                sequence=idx + 1,
                mile_marker=round(scaled_miles[idx], 2),
                longitude=lng,
                latitude=lat,
                segment_miles=round(max(0.0, next_mid - prev_mid), 3),
            )
        )

    return result
