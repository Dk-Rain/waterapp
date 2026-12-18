from django.db import models


class CheckpointRiskAssessment(models.Model):
    """Computed weather and load-rule classification for a RouteCheckpoint."""

    checkpoint = models.OneToOneField(
        "routing.RouteCheckpoint",
        related_name="risk_assessment",
        on_delete=models.CASCADE,
    )
    hour_offset = models.PositiveSmallIntegerField(default=0)
    risk_level = models.CharField(max_length=20)
    risk_score = models.FloatField()
    wind_level = models.CharField(max_length=20)
    rain_level = models.CharField(max_length=20)
    snow_level = models.CharField(max_length=20)
    load_rule_triggered = models.CharField(max_length=120, blank=True, default="")

    def __str__(self) -> str:
        return f"Checkpoint {self.checkpoint_id}: {self.risk_level} ({self.risk_score:.2f})"
