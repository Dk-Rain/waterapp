from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from routing.services import RoutingConfigurationError, RoutingLookupError
from weather.services import WeatherLookupError

from .models import Trip
from .serializers import AnalyseTripRequestSerializer, TripSummarySerializer
from .services import analyse_and_save_trip, evaluate_saved_trip_at_hour


@api_view(["GET"])
def health_check(_request):
    """Report backend readiness, database engine, and active routing provider."""
    db_engine = settings.DATABASES["default"]["ENGINE"].rsplit(".", 1)[-1]
    provider = "here" if settings.HERE_API_KEY else ("mapbox" if settings.MAPBOX_ACCESS_TOKEN else "unconfigured")
    return Response(
        {
            "status": "ok",
            "database": db_engine,
            "routingProvider": provider,
        }
    )


@api_view(["GET"])
def list_trips(_request):
    """List recent analysed trips."""
    trips = Trip.objects.prefetch_related("recommendations__recommended_route")[:20]
    serializer = TripSummarySerializer(trips, many=True)
    return Response({"trips": serializer.data})


@api_view(["POST"])
def analyse_trip(request):
    """Analyse routes, checkpoints, 0-48h forecasts, and load-aware risk for a trip."""
    serializer = AnalyseTripRequestSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    try:
        result = analyse_and_save_trip(
            origin=data["origin"],
            destination=data["destination"],
            departure_label=data["departure"].isoformat(),
            departure_at=data["departure"],
            cargo_weight_lb=data["cargoWeightLb"],
            checkpoint_interval_miles=data["checkpointIntervalMiles"],
            forecast_hour=data["forecastHour"],
        )
    except RoutingConfigurationError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    except (RoutingLookupError, WeatherLookupError) as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    return Response(result, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def trip_forecast(request, trip_id: int):
    """Evaluate a saved trip's routes at any forecast hour offset (0..48)."""
    trip = get_object_or_404(Trip, pk=trip_id)
    raw_hour = request.query_params.get("hour", str(trip.forecast_hour))
    try:
        hour = int(raw_hour)
    except ValueError:
        return Response(
            {"detail": "Forecast hour must be an integer between 0 and 48."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    if hour < 0 or hour > 48:
        return Response(
            {"detail": "Forecast hour must be between 0 and 48."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return Response(evaluate_saved_trip_at_hour(trip, hour))
