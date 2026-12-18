from django.contrib import admin

from .models import RouteCheckpoint, RouteOption

admin.site.register(RouteOption)
admin.site.register(RouteCheckpoint)
