from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APIClient

from routing.services import RawRoute
from trips.services import _evaluate_route_at_hour
from weather.services import HourlyForecastPoint


def _fake_hourly(wind_speed: float, wind_gusts: float, rain: float = 0.0, snow: float = 0.0):
    start = datetime(2026, 12, 20)
    return [
        HourlyForecastPoint(
            hour_offset=h,
            forecast_time=(start + timedelta(hours=h)).isoformat(),
            wind_speed_mph=wind_speed if h < 24 else 48.0,
            wind_gusts_mph=wind_gusts if h < 24 else 50.0,
            rain_in_hr=rain,
            snow_in_hr=snow,
            precipitation_in_hr=rain + snow,
        )
        for h in range(49)
    ]


class TripApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_health_endpoint(self):
        resp = self.client.get("/api/health/")
        self.assertEqual(resp.status_code, 200)
        self.assertEqual(resp.json()["status"], "ok")

    def test_checkpoint_uses_weather_at_its_estimated_arrival(self):
        hourly = _fake_hourly(10.0, 10.0)
        hourly[1] = HourlyForecastPoint(
            hour_offset=1,
            forecast_time="2026-12-20T01:00:00",
            wind_speed_mph=56.0,
            wind_gusts_mph=56.0,
            rain_in_hr=0.0,
            snow_in_hr=0.0,
            precipitation_in_hr=0.0,
        )
        result = _evaluate_route_at_hour(
            route_code="Option 1",
            distance_miles=100.0,
            duration_minutes=60.0,
            geometry=[[-87.0, 41.0], [-86.0, 41.0]],
            checkpoints_data=[
                {
                    "sequence": 1,
                    "mile_marker": 100.0,
                    "segment_miles": 100.0,
                    "longitude": -86.0,
                    "latitude": 41.0,
                    "hourly_points": hourly,
                }
            ],
            forecast_hour=0,
            cargo_weight_lb=1000,
            departure_at=datetime(2026, 12, 20, tzinfo=timezone.utc),
        )
        checkpoint = result["checkpoints"][0]
        self.assertEqual(checkpoint["forecastTime"], "2026-12-20T01:00:00")
        self.assertEqual(checkpoint["riskLevel"], "No Travel")

    @patch("trips.services.fetch_hourly_weather_batch")
    @patch("trips.services.fetch_alternative_routes")
    def test_analyse_and_forecast_slider_persistence(self, mock_routes, mock_weather):
        mock_routes.return_value = (
            "here",
            [
                RawRoute(
                    distance_miles=100.0,
                    duration_minutes=120.0,
                    geometry=[[-87.6298, 41.8781], [-86.0, 41.8781]],
                ),
                RawRoute(
                    distance_miles=95.0,
                    duration_minutes=110.0,
                    geometry=[[-87.6298, 41.8781], [-86.2, 42.1]],
                ),
            ],
        )

        def fake_weather_batch(coords):
            # Route 1 stays Low at h=0, Route 2 has Severe wind (48 mph, 35k lb -> No Travel!)
            midpoint = len(coords) // 2
            return [_fake_hourly(14.0, 18.0) for _ in range(midpoint)] + [
                _fake_hourly(46.0, 48.0) for _ in range(len(coords) - midpoint)
            ]

        mock_weather.side_effect = fake_weather_batch

        resp = self.client.post(
            "/api/trips/analyse/",
            {
                "origin": "Chicago, IL",
                "destination": "Detroit, MI",
                "departure": "2026-12-20T00:00:00Z",
                "cargoWeightLb": 35000,
                "checkpointIntervalMiles": 50,
                "forecastHour": 0,
            },
            format="json",
        )
        self.assertEqual(resp.status_code, 201)
        payload = resp.json()
        self.assertEqual(payload["routingProvider"], "here")
        self.assertEqual(len(payload["routes"]), 2)
        self.assertEqual(payload["routes"][0]["riskLevel"], "Low")
        self.assertEqual(payload["routes"][1]["riskLevel"], "No Travel")
        self.assertIn("estimatedArrival", payload["routes"][0]["checkpoints"][0])

        # Forecast at +24h raises wind to 48-50 mph + 35,000 lb -> No Travel
        trip_id = payload["tripId"]
        forecast_resp = self.client.get(f"/api/trips/{trip_id}/forecast/?hour=24")
        self.assertEqual(forecast_resp.status_code, 200)
        self.assertEqual(forecast_resp.json()["routes"][0]["riskLevel"], "No Travel")

        trips_resp = self.client.get("/api/trips/")
        self.assertEqual(trips_resp.status_code, 200)
        self.assertEqual(len(trips_resp.json()["trips"]), 1)
