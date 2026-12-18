from django.db import models


class RouteRecommendation(models.Model):
    """Ranked recommendation summary produced for a Trip."""

    trip = models.ForeignKey(
        "trips.Trip",
        related_name="recommendations",
        on_delete=models.CASCADE,
    )
    recommended_route = models.ForeignKey(
        "routing.RouteOption",
        related_name="recommendations",
        on_delete=models.CASCADE,
    )
    forecast_hour = models.PositiveSmallIntegerField(default=0)
    rationale = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Trip {self.trip_id} -> {self.recommended_route.route_code} (+{self.forecast_hour}h)"
