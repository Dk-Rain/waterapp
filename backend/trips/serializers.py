from rest_framework import serializers

from .models import Trip


class AnalyseTripRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=255, trim_whitespace=True)
    destination = serializers.CharField(max_length=255, trim_whitespace=True)
    departure = serializers.CharField(
        max_length=120,
        required=False,
        allow_blank=True,
        default="",
    )
    cargoWeightLb = serializers.IntegerField(min_value=0, max_value=200000, default=35000)
    checkpointIntervalMiles = serializers.ChoiceField(choices=[10, 25, 50], default=25)
    forecastHour = serializers.IntegerField(min_value=0, max_value=48, default=0)


class TripSummarySerializer(serializers.ModelSerializer):
    recommendedRoute = serializers.SerializerMethodField()
    recommendationReason = serializers.SerializerMethodField()

    class Meta:
        model = Trip
        fields = [
            "id",
            "origin",
            "destination",
            "departure_label",
            "cargo_weight_lb",
            "checkpoint_interval_miles",
            "forecast_hour",
            "routing_provider",
            "created_at",
            "recommendedRoute",
            "recommendationReason",
        ]

    def get_recommendedRoute(self, obj: Trip) -> str | None:
        rec = obj.recommendations.select_related("recommended_route").first()
        return rec.recommended_route.route_code if rec else None

    def get_recommendationReason(self, obj: Trip) -> str:
        rec = obj.recommendations.first()
        return rec.rationale if rec else ""
