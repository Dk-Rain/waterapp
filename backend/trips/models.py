from django.db import models


class Trip(models.Model):
    """A freight route-analysis journey submitted by a dispatcher."""

    origin = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)
    departure_label = models.CharField(max_length=120, blank=True, default="")
    departure_at = models.DateTimeField(null=True, blank=True)
    cargo_weight_lb = models.PositiveIntegerField(default=35000)
    checkpoint_interval_miles = models.PositiveSmallIntegerField(default=25)
    forecast_hour = models.PositiveSmallIntegerField(default=0)
    routing_provider = models.CharField(max_length=32, default="here")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.origin} -> {self.destination} ({self.cargo_weight_lb} lb)"
