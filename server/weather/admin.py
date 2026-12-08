from django.contrib import admin

from .models import MemoryWeather, PlanWeather, WeatherCache

admin.site.register(WeatherCache)
admin.site.register(MemoryWeather)
admin.site.register(PlanWeather)
