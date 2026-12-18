from django.db import models


class WeatherRecord(models.Model):
    """Hourly Open-Meteo weather snapshot stored for a RouteCheckpoint."""

    checkpoint = models.ForeignKey(
        "routing.RouteCheckpoint",
        related_name="weather_records",
        on_delete=models.CASCADE,
    )
    hour_offset = models.PositiveSmallIntegerField(default=0)
    forecast_time = models.CharField(max_length=64, blank=True, default="")
    wind_speed_mph = models.FloatField(default=0.0)
    wind_gusts_mph = models.FloatField(default=0.0)
    rain_in_hr = models.FloatField(default=0.0)
    snow_in_hr = models.FloatField(default=0.0)
    precipitation_in_hr = models.FloatField(default=0.0)

    class Meta:
        ordering = ["hour_offset", "id"]
        unique_together = [("checkpoint", "hour_offset")]

    def __str__(self) -> str:
        return f"Checkpoint {self.checkpoint_id} (+{self.hour_offset}h)"
