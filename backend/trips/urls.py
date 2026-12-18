from django.urls import path

from . import views

urlpatterns = [
    path("health/", views.health_check, name="health-check"),
    path("trips/", views.list_trips, name="list-trips"),
    path("trips/analyse/", views.analyse_trip, name="analyse-trip"),
    path("trips/<int:trip_id>/forecast/", views.trip_forecast, name="trip-forecast"),
]
