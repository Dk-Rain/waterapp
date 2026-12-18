from django.db import models


class RouteOption(models.Model):
    """A candidate driving route retrieved for a Trip."""

    trip = models.ForeignKey("trips.Trip", related_name="routes", on_delete=models.CASCADE)
    route_code = models.CharField(max_length=32)
    distance_miles = models.FloatField()
    duration_minutes = models.FloatField()
    geometry = models.JSONField(default=list)
    average_risk = models.FloatField(default=0.0)
    risk_level = models.CharField(max_length=20, default="Low")
    low_miles = models.FloatField(default=0.0)
    moderate_miles = models.FloatField(default=0.0)
    high_risk_miles = models.FloatField(default=0.0)
    severe_miles = models.FloatField(default=0.0)
    no_travel_miles = models.FloatField(default=0.0)
    rank = models.PositiveSmallIntegerField(default=1)

    class Meta:
        ordering = ["rank", "id"]

    def __str__(self) -> str:
        return f"{self.route_code} ({self.distance_miles:.1f} mi, {self.risk_level})"


class RouteCheckpoint(models.Model):
    """A distance-sampled coordinate along a RouteOption."""

    route_option = models.ForeignKey(
        RouteOption,
        related_name="checkpoints",
        on_delete=models.CASCADE,
    )
    sequence = models.PositiveIntegerField()
    mile_marker = models.FloatField()
    longitude = models.FloatField()
    latitude = models.FloatField()
    segment_miles = models.FloatField(default=0.0)

    class Meta:
        ordering = ["sequence"]

    def __str__(self) -> str:
        return f"{self.route_option.route_code} @ {self.mile_marker:.1f} mi"
