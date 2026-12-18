"""Trip orchestration service connecting routing, weather, risk_engine, and recommendations."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone as datetime_timezone
from typing import Any

from django.db import transaction
from django.utils import timezone

from recommendations.models import RouteRecommendation
from recommendations.services import build_recommendation_rationale, rank_routes
from risk_engine.models import CheckpointRiskAssessment
from risk_engine.services import aggregate_route_risk, evaluate_checkpoint
from routing.checkpoints import generate_checkpoints
from routing.models import RouteCheckpoint, RouteOption
from routing.services import fetch_alternative_routes
from weather.models import WeatherRecord
from weather.services import HourlyForecastPoint, fetch_hourly_weather_batch

from .models import Trip


def _serialize_checkpoint_hour(
    point: HourlyForecastPoint,
    cargo_weight_lb: int,
) -> dict[str, Any]:
    evaluation = evaluate_checkpoint(
        wind_speed_mph=point.wind_speed_mph,
        wind_gusts_mph=point.wind_gusts_mph,
        rain_in_hr=point.rain_in_hr,
        snow_in_hr=point.snow_in_hr,
        cargo_weight_lb=cargo_weight_lb,
    )
    return {
        "hourOffset": point.hour_offset,
        "forecastTime": point.forecast_time,
        "windSpeed": point.wind_speed_mph,
        "windGusts": point.wind_gusts_mph,
        "rain": point.rain_in_hr,
        "snow": point.snow_in_hr,
        "precipitation": point.precipitation_in_hr,
        "risk": evaluation.risk_score,
        "riskLevel": evaluation.risk_level,
        "windLevel": evaluation.wind_level,
        "rainLevel": evaluation.rain_level,
        "snowLevel": evaluation.snow_level,
        "loadRuleTriggered": evaluation.load_rule_triggered,
    }


def _forecast_datetime(value: str) -> datetime:
    """Parse Open-Meteo timestamps as UTC when their offset is omitted."""
    parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=datetime_timezone.utc)
    return parsed.astimezone(datetime_timezone.utc)


def _evaluate_route_at_hour(
    *,
    route_code: str,
    distance_miles: float,
    duration_minutes: float,
    geometry: list[list[float]],
    checkpoints_data: list[dict[str, Any]],
    forecast_hour: int,
    cargo_weight_lb: int,
    departure_at: datetime,
) -> dict[str, Any]:
    cp_payloads: list[dict[str, Any]] = []
    agg_inputs: list[tuple[float, Any]] = []

    for cp in checkpoints_data:
        hourly_points: list[HourlyForecastPoint] = cp["hourly_points"]
        progress = 0.0 if distance_miles <= 0 else min(1.0, max(0.0, cp["mile_marker"] / distance_miles))
        # The slider is a what-if departure delay. Each checkpoint uses the
        # forecast closest to its own estimated truck-arrival time.
        estimated_arrival = departure_at + timedelta(
            minutes=duration_minutes * progress + forecast_hour * 60
        )
        target_idx = min(
            range(len(hourly_points)),
            key=lambda index: abs(_forecast_datetime(hourly_points[index].forecast_time) - estimated_arrival),
        )
        active_point = hourly_points[target_idx]
        active_eval = evaluate_checkpoint(
            wind_speed_mph=active_point.wind_speed_mph,
            wind_gusts_mph=active_point.wind_gusts_mph,
            rain_in_hr=active_point.rain_in_hr,
            snow_in_hr=active_point.snow_in_hr,
            cargo_weight_lb=cargo_weight_lb,
        )
        agg_inputs.append((cp["segment_miles"], active_eval))
        cp_payloads.append(
            {
                "sequence": cp["sequence"],
                "mileMarker": cp["mile_marker"],
                "segmentMiles": cp["segment_miles"],
                "coordinate": [cp["longitude"], cp["latitude"]],
                "estimatedArrival": estimated_arrival.isoformat(),
                "forecastTime": active_point.forecast_time,
                "windSpeed": active_point.wind_speed_mph,
                "windGusts": active_point.wind_gusts_mph,
                "rain": active_point.rain_in_hr,
                "snow": active_point.snow_in_hr,
                "precipitation": active_point.precipitation_in_hr,
                "risk": active_eval.risk_score,
                "riskLevel": active_eval.risk_level,
                "windLevel": active_eval.wind_level,
                "rainLevel": active_eval.rain_level,
                "snowLevel": active_eval.snow_level,
                "loadRuleTriggered": active_eval.load_rule_triggered,
                "hourly": [
                    _serialize_checkpoint_hour(item, cargo_weight_lb) for item in hourly_points
                ],
            }
        )

    summary = aggregate_route_risk(agg_inputs)
    return {
        "id": route_code,
        "distanceMiles": round(distance_miles, 2),
        "durationMinutes": round(duration_minutes, 2),
        "duration_minutes": duration_minutes,
        "geometry": geometry,
        "averageRisk": summary["average_risk"],
        "average_risk": summary["average_risk"],
        "riskLevel": summary["risk_level"],
        "lowMiles": summary["low_miles"],
        "moderateMiles": summary["moderate_miles"],
        "highRiskMiles": summary["high_risk_miles"],
        "high_risk_miles": summary["high_risk_miles"],
        "severeMiles": summary["severe_miles"],
        "severe_miles": summary["severe_miles"],
        "noTravelMiles": summary["no_travel_miles"],
        "no_travel_miles": summary["no_travel_miles"],
        "checkpoints": cp_payloads,
    }


def _to_api_route(ranked_route: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": ranked_route["id"],
        "rank": ranked_route["rank"],
        "isRecommended": ranked_route["is_recommended"],
        "distanceMiles": ranked_route["distanceMiles"],
        "durationMinutes": ranked_route["durationMinutes"],
        "geometry": ranked_route["geometry"],
        "averageRisk": ranked_route["averageRisk"],
        "riskLevel": ranked_route["riskLevel"],
        "lowMiles": ranked_route["lowMiles"],
        "moderateMiles": ranked_route["moderateMiles"],
        "highRiskMiles": ranked_route["highRiskMiles"],
        "severeMiles": ranked_route["severeMiles"],
        "noTravelMiles": ranked_route["noTravelMiles"],
        "checkpoints": ranked_route["checkpoints"],
    }


@transaction.atomic
def analyse_and_save_trip(
    *,
    origin: str,
    destination: str,
    departure_label: str = "",
    departure_at: datetime | None = None,
    cargo_weight_lb: int = 35000,
    checkpoint_interval_miles: int = 25,
    forecast_hour: int = 0,
) -> dict[str, Any]:
    """Fetch routes & weather, score checkpoints, rank alternatives, and persist to DB."""
    provider, raw_routes = fetch_alternative_routes(origin, destination)
    departure_at = departure_at or timezone.now()
    if timezone.is_naive(departure_at):
        departure_at = timezone.make_aware(departure_at, datetime_timezone.utc)

    route_bundles: list[dict[str, Any]] = []
    flat_coords: list[tuple[float, float]] = []

    for idx, raw in enumerate(raw_routes):
        generated = generate_checkpoints(
            raw.geometry,
            interval_miles=checkpoint_interval_miles,
            total_distance_miles=raw.distance_miles,
        )
        start_offset = len(flat_coords)
        for cp in generated:
            flat_coords.append((cp.longitude, cp.latitude))
        route_bundles.append(
            {
                "raw": raw,
                "generated": generated,
                "weather_slice": (start_offset, start_offset + len(generated)),
                "temp_code": f"Option {idx + 1}",
            }
        )

    hourly_batches = fetch_hourly_weather_batch(flat_coords)

    evaluated_routes: list[dict[str, Any]] = []
    for bundle in route_bundles:
        start_idx, end_idx = bundle["weather_slice"]
        checkpoints_data = []
        for cp, hourly_points in zip(bundle["generated"], hourly_batches[start_idx:end_idx]):
            checkpoints_data.append(
                {
                    "sequence": cp.sequence,
                    "mile_marker": cp.mile_marker,
                    "segment_miles": cp.segment_miles,
                    "longitude": cp.longitude,
                    "latitude": cp.latitude,
                    "hourly_points": hourly_points,
                }
            )
        evaluated = _evaluate_route_at_hour(
            route_code=bundle["temp_code"],
            distance_miles=bundle["raw"].distance_miles,
            duration_minutes=bundle["raw"].duration_minutes,
            geometry=bundle["raw"].geometry,
            checkpoints_data=checkpoints_data,
            forecast_hour=forecast_hour,
            cargo_weight_lb=cargo_weight_lb,
            departure_at=departure_at,
        )
        evaluated_routes.append(evaluated)

    ranked = rank_routes(evaluated_routes)
    rationale = build_recommendation_rationale(ranked[0])

    trip = Trip.objects.create(
        origin=origin,
        destination=destination,
        departure_label=departure_label,
        departure_at=departure_at,
        cargo_weight_lb=cargo_weight_lb,
        checkpoint_interval_miles=checkpoint_interval_miles,
        forecast_hour=forecast_hour,
        routing_provider=provider,
    )

    saved_routes: list[RouteOption] = []
    for route_item in ranked:
        route_obj = RouteOption.objects.create(
            trip=trip,
            route_code=route_item["id"],
            distance_miles=route_item["distanceMiles"],
            duration_minutes=route_item["durationMinutes"],
            geometry=route_item["geometry"],
            average_risk=route_item["averageRisk"],
            risk_level=route_item["riskLevel"],
            low_miles=route_item["lowMiles"],
            moderate_miles=route_item["moderateMiles"],
            high_risk_miles=route_item["highRiskMiles"],
            severe_miles=route_item["severeMiles"],
            no_travel_miles=route_item["noTravelMiles"],
            rank=route_item["rank"],
        )
        saved_routes.append(route_obj)

        for cp_item in route_item["checkpoints"]:
            cp_obj = RouteCheckpoint.objects.create(
                route_option=route_obj,
                sequence=cp_item["sequence"],
                mile_marker=cp_item["mileMarker"],
                longitude=cp_item["coordinate"][0],
                latitude=cp_item["coordinate"][1],
                segment_miles=cp_item["segmentMiles"],
            )
            CheckpointRiskAssessment.objects.create(
                checkpoint=cp_obj,
                hour_offset=forecast_hour,
                risk_level=cp_item["riskLevel"],
                risk_score=cp_item["risk"],
                wind_level=cp_item["windLevel"],
                rain_level=cp_item["rainLevel"],
                snow_level=cp_item["snowLevel"],
                load_rule_triggered=cp_item["loadRuleTriggered"],
            )
            WeatherRecord.objects.bulk_create(
                [
                    WeatherRecord(
                        checkpoint=cp_obj,
                        hour_offset=hour_item["hourOffset"],
                        forecast_time=hour_item["forecastTime"],
                        wind_speed_mph=hour_item["windSpeed"],
                        wind_gusts_mph=hour_item["windGusts"],
                        rain_in_hr=hour_item["rain"],
                        snow_in_hr=hour_item["snow"],
                        precipitation_in_hr=hour_item["precipitation"],
                    )
                    for hour_item in cp_item["hourly"]
                ]
            )

    RouteRecommendation.objects.create(
        trip=trip,
        recommended_route=saved_routes[0],
        forecast_hour=forecast_hour,
        rationale=rationale,
    )

    return {
        "tripId": trip.id,
        "origin": trip.origin,
        "destination": trip.destination,
        "departure": trip.departure_at.isoformat(),
        "cargoWeightLb": trip.cargo_weight_lb,
        "checkpointIntervalMiles": trip.checkpoint_interval_miles,
        "forecastHour": trip.forecast_hour,
        "routingProvider": trip.routing_provider,
        "recommendationReason": rationale,
        "routes": [_to_api_route(item) for item in ranked],
    }


def evaluate_saved_trip_at_hour(trip: Trip, forecast_hour: int) -> dict[str, Any]:
    """Re-score and re-rank a saved Trip for any hour (0..48) using stored WeatherRecords."""
    evaluated_routes: list[dict[str, Any]] = []
    routes = trip.routes.prefetch_related("checkpoints__weather_records").all()

    for route_obj in routes:
        checkpoints_data = []
        for cp in route_obj.checkpoints.all():
            records = list(cp.weather_records.all())
            hourly_points = [
                HourlyForecastPoint(
                    hour_offset=rec.hour_offset,
                    forecast_time=rec.forecast_time,
                    wind_speed_mph=rec.wind_speed_mph,
                    wind_gusts_mph=rec.wind_gusts_mph,
                    rain_in_hr=rec.rain_in_hr,
                    snow_in_hr=rec.snow_in_hr,
                    precipitation_in_hr=rec.precipitation_in_hr,
                )
                for rec in records
            ]
            if hourly_points:
                checkpoints_data.append(
                    {
                        "sequence": cp.sequence,
                        "mile_marker": cp.mile_marker,
                        "segment_miles": cp.segment_miles,
                        "longitude": cp.longitude,
                        "latitude": cp.latitude,
                        "hourly_points": hourly_points,
                    }
                )

        evaluated = _evaluate_route_at_hour(
            route_code=route_obj.route_code,
            distance_miles=route_obj.distance_miles,
            duration_minutes=route_obj.duration_minutes,
            geometry=route_obj.geometry,
            checkpoints_data=checkpoints_data,
            forecast_hour=forecast_hour,
            cargo_weight_lb=trip.cargo_weight_lb,
            departure_at=trip.departure_at or timezone.now(),
        )
        evaluated_routes.append(evaluated)

    ranked = rank_routes(evaluated_routes)
    rationale = build_recommendation_rationale(ranked[0]) if ranked else ""
    return {
        "tripId": trip.id,
        "origin": trip.origin,
        "destination": trip.destination,
        "departure": (trip.departure_at or timezone.now()).isoformat(),
        "cargoWeightLb": trip.cargo_weight_lb,
        "checkpointIntervalMiles": trip.checkpoint_interval_miles,
        "forecastHour": forecast_hour,
        "routingProvider": trip.routing_provider,
        "recommendationReason": rationale,
        "routes": [_to_api_route(item) for item in ranked],
    }
